import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, '..', '..');
const workerPath = path.join(currentDirectory, 'liver_shap_service.py');
const localPython = path.join(projectRoot, '.venv', 'Scripts', 'python.exe');
const unavailable = message => ({ status: 'unavailable', error: message, contributors: [] });

class LiverShapService {
  constructor() {
    this.worker = null;
    this.pending = new Map();
    this.sequence = 0;
    this.failure = null;
  }

  start() {
    if (this.worker || this.failure) return;
    const python = process.env.PYTHON_PATH || (fs.existsSync(localPython) ? localPython : 'python');
    try {
      this.worker = spawn(python, ['-u', workerPath], { cwd: projectRoot, stdio: ['pipe', 'pipe', 'pipe'] });
      readline.createInterface({ input: this.worker.stdout }).on('line', line => this.handleLine(line));
      this.worker.stderr.on('data', chunk => console.error(`SHAP worker: ${chunk.toString().trim()}`));
      this.worker.on('error', error => this.stop(error.message));
      this.worker.on('exit', code => this.stop(`worker exited with code ${code}`));
    } catch (error) {
      this.stop(error instanceof Error ? error.message : String(error));
    }
  }

  handleLine(line) {
    try {
      const message = JSON.parse(line);
      const request = this.pending.get(message.id);
      if (!request) return;
      this.pending.delete(message.id);
      clearTimeout(request.timer);
      message.error ? request.reject(new Error(message.error)) : request.resolve(message.result);
    } catch (error) {
      console.error('Invalid SHAP worker response:', error instanceof Error ? error.message : error);
    }
  }

  stop(reason) {
    this.failure = reason;
    this.worker = null;
    for (const request of this.pending.values()) {
      clearTimeout(request.timer);
      request.reject(new Error(reason));
    }
    this.pending.clear();
  }

  async explain(features, limit = 5) {
    this.start();
    if (!this.worker) return unavailable(this.failure || 'SHAP worker could not start.');
    const id = ++this.sequence;
    try {
      return await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          this.pending.delete(id);
          reject(new Error('SHAP explanation timed out.'));
        }, 15000);
        this.pending.set(id, { resolve, reject, timer });
        this.worker.stdin.write(`${JSON.stringify({ id, features, limit })}\n`);
      });
    } catch (error) {
      console.error('SHAP explanation unavailable:', error instanceof Error ? error.message : error);
      return unavailable(error instanceof Error ? error.message : 'Explanation failed.');
    }
  }

  close() {
    if (this.worker) this.worker.kill();
    this.worker = null;
  }
}

export const liverShapService = new LiverShapService();

export function createLlmExplanationContext(prediction, explanation) {
  return {
    prediction: prediction.prediction === 'Liver disease label' ? 'Liver disease possible' : 'Liver disease unlikely',
    modelScore: prediction.scores.find(item => item.name === 'Liver disease label')?.score / 100,
    shapOutputSpace: explanation.outputSpace,
    importantFeatures: (explanation.contributors || []).map(item => ({
      feature: item.displayName,
      value: item.value,
      shapValue: item.shapValue,
      direction: item.direction === 'increases_prediction' ? 'toward_risk' : 'away_from_risk',
    })),
  };
}
