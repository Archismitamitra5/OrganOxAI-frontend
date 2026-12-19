import assert from 'node:assert/strict';
import express from 'express';
import { createApiRouter } from './server/api.js';
import { liverShapService } from './server/xai/liver-shap-service.js';

const app = express();
app.use('/api', createApiRouter({ enableAi: false }));

const server = app.listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));

try {
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const healthResponse = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthResponse.status, 200);
  const health = await healthResponse.json();
  assert.equal(health.status, 'ok');
  assert.deepEqual(health.models, ['xgboost-liver-ilpd']);

  const liverResponse = await fetch(`${baseUrl}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'xgboost-liver-ilpd', age: 52, gender: 'male', totalBilirubin: 3.4,
      directBilirubin: 1.7, alkalinePhosphatase: 315, alanineAminotransferase: 84,
      aspartateAminotransferase: 112, totalProteins: 6.1, albumin: 2.8,
      albuminGlobulinRatio: 0.8,
    }),
  });
  assert.equal(liverResponse.status, 200);
  const liver = await liverResponse.json();
  assert.equal(liver.model.type, 'XGBoost binary liver-disease classifier');
  assert.equal(liver.model.classCount, 2);
  assert.equal(liver.model.trainingPercent, 85);
  assert.equal(liver.model.testPercent, 15);
  assert.equal(liver.scores.reduce((sum, item) => sum + item.score, 0), 100);
  assert.match(liver.prediction, /Liver disease label|No liver disease label/);
  assert.equal(liver.aiTranscriptStatus, 'disabled');
  assert.equal(liver.explanation.status, 'available');
  assert.equal(liver.explanation.outputSpace, 'raw_margin_log_odds');
  assert.equal(liver.explanation.contributors.length, 5);
  assert.ok(liver.explanation.contributors.every(item => Number.isFinite(item.shapValue)));
  assert.ok(liver.explanation.contributors.every(item => item.feature in {
    age: 1, totalBilirubin: 1, directBilirubin: 1, alkalinePhosphatase: 1,
    alanineAminotransferase: 1, aspartateAminotransferase: 1, totalProteins: 1,
    albumin: 1, albuminGlobulinRatio: 1, indirectBilirubin: 1, globulin: 1,
    astAltRatio: 1, albuminProteinFraction: 1, gender_female: 1, gender_male: 1,
  }));
  const magnitudes = liver.explanation.contributors.map(item => Math.abs(item.shapValue));
  assert.deepEqual(magnitudes, [...magnitudes].sort((first, second) => second - first));

  const invalidResponse = await fetch(`${baseUrl}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ age: -1 }),
  });
  assert.equal(invalidResponse.status, 400);

  console.log('ML API integration checks passed.');
} finally {
  liverShapService.close();
  await new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
}
