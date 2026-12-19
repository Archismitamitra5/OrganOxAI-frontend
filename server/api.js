import express from 'express';
import { encodeLiverInput, predictLiverXgboost, liverXgboostMetadata } from './liver-xgboost-model.js';
import { createLlmExplanationContext, liverShapService } from './xai/liver-shap-service.js';

const TRANSCRIPT_WORD_LIMIT = 120;
const LIVER_TRANSCRIPT_INSTRUCTIONS = `Write a practical liver-risk assessment of no more than ${TRANSCRIPT_WORD_LIMIT} words for the patient. Use the selected ILPD screening label, its score, and the supplied laboratory measurements together. When stating why the model selected its label, cite only the supplied TreeSHAP contributors; never invent or substitute model-driving factors. SHAP values are raw-margin influences, not probability changes or medical causes. The score is classifier confidence, not disease severity; assess concern as low, moderate, or high from the overall measurement pattern and state that distinction clearly. Identify concerning bilirubin, ALT, AST, alkaline-phosphatase, protein, albumin, or A/G-ratio measurements without inventing reference ranges, symptoms, history, or a specific liver diagnosis.

Give concrete next steps proportionate to concern: when to arrange a clinician review and repeat liver testing; avoiding alcohol; avoiding unnecessary acetaminophen, herbal products, or supplements until reviewed; maintaining hydration, balanced nutrition, and a healthy weight; and discussing every medication change with a clinician. Never tell the patient to stop prescribed medication independently. Mention emergency assessment only for red-flag symptoms such as confusion, fainting, vomiting blood, black stools, severe abdominal pain, or rapidly worsening jaundice. End by saying this is screening guidance, not a diagnosis.`;

const LIVER_FIELDS = [
  ['age', 'Age', 'years'],
  ['gender', 'Gender', ''],
  ['totalBilirubin', 'Total bilirubin', 'mg/dL'],
  ['directBilirubin', 'Direct bilirubin', 'mg/dL'],
  ['alkalinePhosphatase', 'Alkaline phosphatase', 'U/L'],
  ['alanineAminotransferase', 'Alanine aminotransferase (ALT)', 'U/L'],
  ['aspartateAminotransferase', 'Aspartate aminotransferase (AST)', 'U/L'],
  ['totalProteins', 'Total proteins', 'g/dL'],
  ['albumin', 'Albumin', 'g/dL'],
  ['albuminGlobulinRatio', 'Albumin/globulin ratio', 'ratio'],
];

function capWords(text, limit = TRANSCRIPT_WORD_LIMIT) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return `${words.slice(0, limit).join(' ')}${words.length > limit ? '…' : ''}`;
}

function extractOutputText(response) {
  if (typeof response.output_text === 'string') return response.output_text;

  return (response.output || [])
    .flatMap(item => item.content || [])
    .filter(item => item.type === 'output_text' && typeof item.text === 'string')
    .map(item => item.text)
    .join('\n');
}

function summarizeClinicalInputs(input) {
  return LIVER_FIELDS
    .filter(([key]) => input[key] !== undefined)
    .map(([key, label, unit]) => `${label}: ${input[key]}${unit ? ` ${unit}` : ''}`)
    .join(', ');
}

async function createAiTranscript(prediction, input, explanation, enabled) {
  if (!enabled) {
    return {
      aiTranscript: 'AI interpretation is disabled for this test run.',
      aiTranscriptStatus: 'disabled',
    };
  }

  if (!process.env.OPENAI_API_KEY) {
    return {
      aiTranscript: 'Add OPENAI_API_KEY to the server .env file to enable the 120-word AI risk explanation.',
      aiTranscriptStatus: 'not_configured',
    };
  }

  const scoreSummary = prediction.scores.map(item => `${item.name}: ${item.score}%`).join(', ');
  const clinicalSummary = summarizeClinicalInputs(input);
  const explanationContext = explanation.status === 'available'
    ? JSON.stringify(createLlmExplanationContext(prediction, explanation))
    : 'SHAP explanation unavailable; do not claim which features drove the model.';

  try {
    const apiResponse = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-5.6-luna',
        store: false,
        max_output_tokens: 300,
        text: { verbosity: 'low' },
        instructions: LIVER_TRANSCRIPT_INSTRUCTIONS,
        input: `Model: ${input.model || 'xgboost-liver-ilpd'}\nSelected screening label: ${prediction.prediction}\nClassifier label scores: ${scoreSummary}\nClinical measurements: ${clinicalSummary}\nTreeSHAP explanation (source of truth for model reasoning): ${explanationContext}`,
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!apiResponse.ok) throw new Error(`OpenAI returned ${apiResponse.status}.`);

    const transcript = capWords(extractOutputText(await apiResponse.json()));
    if (!transcript) throw new Error('OpenAI returned no text.');

    return { aiTranscript: transcript, aiTranscriptStatus: 'generated' };
  } catch (error) {
    console.error('OpenAI transcript unavailable:', error instanceof Error ? error.message : error);
    return {
      aiTranscript: 'AI interpretation is temporarily unavailable. The model scores above were still calculated successfully.',
      aiTranscriptStatus: 'unavailable',
    };
  }
}

export function createApiRouter({ enableAi = true } = {}) {
  const router = express.Router();

  router.use(express.json({ limit: '100kb' }));

  router.get('/health', (_request, response) => {
    response.set('Cache-Control', 'no-store').json({
      status: 'ok',
      model: 'xgboost-liver-ilpd',
      models: ['xgboost-liver-ilpd'],
      liverXgboost: liverXgboostMetadata,
      dashboard: '/model-testing',
      aiTranscript: enableAi && Boolean(process.env.OPENAI_API_KEY),
    });
  });

  router.post('/predict', async (request, response) => {
    try {
      if (request.body.model && request.body.model !== 'xgboost-liver-ilpd') {
        throw new Error('Only the xgboost-liver-ilpd model is active.');
      }
      const features = encodeLiverInput(request.body);
      const prediction = predictLiverXgboost(request.body);
      const explanation = await liverShapService.explain(features, 5);
      if (explanation.status === 'available') {
        const javascriptScore = prediction.scores.find(item => item.name === 'Liver disease label')?.score / 100;
        if (Math.abs(explanation.modelScore - javascriptScore) > 0.011) {
          console.error('SHAP native-model score differs from the JavaScript model score.');
          explanation.status = 'unavailable';
          explanation.error = 'Model consistency check failed.';
          explanation.contributors = [];
        }
      }
      const transcript = await createAiTranscript(prediction, request.body, explanation, enableAi);
      response.set('Cache-Control', 'no-store').json({ ...prediction, explanation, ...transcript });
    } catch (error) {
      response.status(400).json({
        error: error instanceof Error ? error.message : 'Unable to calculate scores.',
      });
    }
  });

  router.use((error, _request, response, _next) => {
    const status = error?.type === 'entity.too.large' ? 413 : 400;
    response.status(status).json({
      error: status === 413 ? 'Request body is too large.' : 'Request body must be valid JSON.',
    });
  });

  return router;
}
