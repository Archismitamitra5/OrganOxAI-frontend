import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(currentDirectory, '..', '..');
const workerPath = path.join(currentDirectory, 'liver_shap_service.py');
const localPython = path.join(projectRoot, '.venv', 'Scripts', 'python.exe');
const START_TIMEOUT_MS = 30000;
const REQUEST_TIMEOUT_MS = 60000;
const MAX_ATTEMPTS = 2;

class LiverShapService {
  constructor() {
    this.worker = null;
    this.ready = null;
    this.pending = new Map();
    this.sequence = 0;
  }

  start() {
    if (this.ready) return this.ready;

    this.ready = new Promise((resolve, reject) => {
      const python = process.env.PYTHON_PATH || (fs.existsSync(localPython) ? localPython : 'python');
      let worker;
      let settled = false;
      const startupTimer = setTimeout(() => fail(new Error('SHAP worker startup timed out.')), START_TIMEOUT_MS);

      const fail = error => {
        if (settled) return;
        settled = true;
        clearTimeout(startupTimer);
        if (worker && this.worker === worker) this.worker = null;
        this.ready = null;
        reject(error);
      };

      try {
        worker = spawn(python, ['-u', workerPath], {
          cwd: projectRoot,
          stdio: ['pipe', 'pipe', 'pipe'],
        });
        this.worker = worker;

        readline.createInterface({ input: worker.stdout }).on('line', line => {
          let message;
          try {
            message = JSON.parse(line);
          } catch (error) {
            console.error('Invalid SHAP worker response:', error instanceof Error ? error.message : error);
            return;
          }

          if (message.type === 'ready') {
            if (settled) return;
            settled = true;
            clearTimeout(startupTimer);
            resolve(worker);
            return;
          }

          const request = this.pending.get(message.id);
          if (!request) return;
          this.pending.delete(message.id);
          clearTimeout(request.timer);
          message.error ? request.reject(new Error(message.error)) : request.resolve(message.result);
        });

        worker.stderr.on('data', chunk => console.error(`SHAP worker: ${chunk.toString().trim()}`));
        worker.on('error', error => {
          fail(error);
          this.stop(worker, error);
        });
        worker.on('exit', code => {
          const error = new Error(`SHAP worker exited with code ${code}.`);
          fail(error);
          this.stop(worker, error);
        });
      } catch (error) {
        fail(error instanceof Error ? error : new Error(String(error)));
      }
    });

    return this.ready;
  }

  stop(worker, reason) {
    if (this.worker === worker) {
      this.worker = null;
      this.ready = null;
    }

    for (const [id, request] of this.pending) {
      if (request.worker !== worker) continue;
      clearTimeout(request.timer);
      this.pending.delete(id);
      request.reject(reason);
    }
  }

  async explain(features, limit = 5) {
    let lastError;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      try {
        const worker = await this.start();
        const id = ++this.sequence;
        return await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            this.pending.delete(id);
            const error = new Error(`SHAP explanation timed out after ${REQUEST_TIMEOUT_MS / 1000} seconds.`);
            worker.kill();
            reject(error);
          }, REQUEST_TIMEOUT_MS);

          this.pending.set(id, { resolve, reject, timer, worker });
          worker.stdin.write(`${JSON.stringify({ id, features, limit })}\n`, error => {
            if (!error) return;
            const request = this.pending.get(id);
            if (!request) return;
            this.pending.delete(id);
            clearTimeout(timer);
            reject(error);
          });
        });
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        console.error(`SHAP attempt ${attempt} failed:`, lastError.message);
        if (attempt < MAX_ATTEMPTS) await new Promise(resolve => setTimeout(resolve, 250));
      }
    }

    throw new Error(`SHAP explanation failed after ${MAX_ATTEMPTS} attempts: ${lastError?.message || 'unknown worker error'}`);
  }

  close() {
    if (this.worker) this.worker.kill();
    this.worker = null;
    this.ready = null;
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
