import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const trained = JSON.parse(fs.readFileSync(path.join(currentDirectory, 'liver-xgboost-model.json'), 'utf8'));
const limits = {
  age: [1, 120],
  totalBilirubin: [0, 100],
  directBilirubin: [0, 50],
  alkalinePhosphatase: [1, 5000],
  alanineAminotransferase: [0, 5000],
  aspartateAminotransferase: [0, 6000],
  totalProteins: [0.1, 15],
  albumin: [0.1, 10],
  albuminGlobulinRatio: [0.05, 5],
};

export function encodeLiverInput(input) {
  const features = Object.fromEntries(trained.featureColumns.map(name => [name, 0]));
  for (const [name, [minimum, maximum]] of Object.entries(limits)) {
    const value = Number(input[name]);
    if (!Number.isFinite(value) || value < minimum || value > maximum) {
      throw new Error(`${name} must be between ${minimum} and ${maximum}.`);
    }
    features[name] = value;
  }
  features.indirectBilirubin = Math.max(0, features.totalBilirubin - features.directBilirubin);
  features.globulin = Math.max(0.01, features.totalProteins - features.albumin);
  features.astAltRatio = features.aspartateAminotransferase / Math.max(1, features.alanineAminotransferase);
  features.albuminProteinFraction = features.albumin / Math.max(0.1, features.totalProteins);
  const gender = input.gender === 'male' ? 'male' : input.gender === 'female' ? 'female' : null;
  if (!gender) throw new Error('gender must be male or female for this ILPD model.');
  if (`gender_${gender}` in features) features[`gender_${gender}`] = 1;
  return features;
}

function treeValue(node, features) {
  if (typeof node.leaf === 'number') return node.leaf;
  const value = features[node.split];
  const childId = Number.isFinite(value) ? (value < node.split_condition ? node.yes : node.no) : node.missing;
  const child = node.children.find(item => item.nodeid === childId);
  if (!child) throw new Error('Invalid liver XGBoost tree structure.');
  return treeValue(child, features);
}

export function predictLiverXgboost(input) {
  const features = encodeLiverInput(input);
  const margin = trained.trees.reduce((sum, tree) => sum + treeValue(tree, features), 0);
  const diseaseScore = 1 / (1 + Math.exp(-margin));
  const positive = diseaseScore >= trained.decisionThreshold;
  return {
    scores: [
      { name: 'Liver disease label', score: Math.round(diseaseScore * 100) },
      { name: 'No liver disease label', score: 100 - Math.round(diseaseScore * 100) },
    ].sort((first, second) => second.score - first.score),
    prediction: positive ? 'Liver disease label' : 'No liver disease label',
    model: {
      type: trained.modelType,
      trainingRows: trained.trainingRows,
      testRows: trained.testRows,
      sourceDataset: trained.sourceDataset,
      classCount: trained.classCount,
      trainingPercent: trained.trainingPercent,
      testPercent: trained.testPercent,
      decisionThreshold: trained.decisionThreshold,
      metrics: trained.metrics,
    },
    disclaimer: 'Research demonstration only. This ILPD label prediction is not a diagnosis, a calibrated clinical probability, or medical advice.',
  };
}

export const liverXgboostMetadata = {
  type: trained.modelType,
  trainingRows: trained.trainingRows,
  testRows: trained.testRows,
  datasetRows: trained.datasetRows,
  duplicatesRemoved: trained.duplicatesRemoved,
  metrics: trained.metrics,
};

export function getGlobalLiverExplanation() {
  return {
    outputSpace: trained.shapOutputSpace || 'raw_margin_log_odds',
    features: trained.globalExplanation || [],
  };
}
