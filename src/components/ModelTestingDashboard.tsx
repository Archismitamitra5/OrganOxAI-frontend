import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  Server,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

interface LiverInput {
  age: number;
  gender: 'female' | 'male';
  totalBilirubin: number;
  directBilirubin: number;
  alkalinePhosphatase: number;
  alanineAminotransferase: number;
  aspartateAminotransferase: number;
  totalProteins: number;
  albumin: number;
  albuminGlobulinRatio: number;
}

interface PredictionResponse {
  scores: Array<{ name: string; score: number }>;
  prediction: 'Liver disease label' | 'No liver disease label';
  model: {
    type: string;
    trainingRows: number;
    sourceDataset: string;
    classCount: number;
    testRows?: number;
    trainingPercent?: number;
    testPercent?: number;
    decisionThreshold?: number;
    metrics?: { accuracy: number; macroF1?: number; weightedF1?: number; balancedAccuracy?: number; sensitivity?: number; specificity?: number; rocAuc?: number };
  };
  disclaimer: string;
  aiTranscript: string;
  aiTranscriptStatus: 'generated' | 'not_configured' | 'unavailable' | 'disabled';
  explanation: {
    status: 'available' | 'unavailable';
    outputSpace?: 'raw_margin_log_odds';
    baseValue?: number;
    modelScore?: number;
    note?: string;
    error?: string;
    contributors: Array<{
      feature: string;
      displayName: string;
      value: number;
      shapValue: number;
      direction: 'increases_prediction' | 'decreases_prediction';
    }>;
  };
}

const LIVER_PROFILES: Array<{ name: string; description: string; values: LiverInput }> = [
  {
    name: 'Lower markers',
    description: 'Synthetic lower-range laboratory profile',
    values: { age: 36, gender: 'female', totalBilirubin: 0.7, directBilirubin: 0.2, alkalinePhosphatase: 170, alanineAminotransferase: 22, aspartateAminotransferase: 24, totalProteins: 7.2, albumin: 4.1, albuminGlobulinRatio: 1.3 },
  },
  {
    name: 'Elevated markers',
    description: 'Synthetic elevated bilirubin and enzymes',
    values: { age: 52, gender: 'male', totalBilirubin: 3.4, directBilirubin: 1.7, alkalinePhosphatase: 315, alanineAminotransferase: 84, aspartateAminotransferase: 112, totalProteins: 6.1, albumin: 2.8, albuminGlobulinRatio: 0.8 },
  },
  {
    name: 'High markers',
    description: 'Synthetic high-range laboratory profile',
    values: { age: 64, gender: 'male', totalBilirubin: 12.5, directBilirubin: 6.4, alkalinePhosphatase: 620, alanineAminotransferase: 240, aspartateAminotransferase: 315, totalProteins: 5.4, albumin: 2.1, albuminGlobulinRatio: 0.6 },
  },
];

const LIVER_FIELDS: Array<{ key: Exclude<keyof LiverInput, 'gender'>; label: string; unit: string; minimum: number; maximum: number; step?: number }> = [
  { key: 'age', label: 'Age', unit: 'years', minimum: 1, maximum: 120 },
  { key: 'totalBilirubin', label: 'Total bilirubin', unit: 'mg/dL', minimum: 0, maximum: 100, step: 0.1 },
  { key: 'directBilirubin', label: 'Direct bilirubin', unit: 'mg/dL', minimum: 0, maximum: 50, step: 0.1 },
  { key: 'alkalinePhosphatase', label: 'Alkaline phosphatase', unit: 'U/L', minimum: 1, maximum: 5000 },
  { key: 'alanineAminotransferase', label: 'ALT', unit: 'U/L', minimum: 0, maximum: 5000 },
  { key: 'aspartateAminotransferase', label: 'AST', unit: 'U/L', minimum: 0, maximum: 6000 },
  { key: 'totalProteins', label: 'Total proteins', unit: 'g/dL', minimum: 0.1, maximum: 15, step: 0.1 },
  { key: 'albumin', label: 'Albumin', unit: 'g/dL', minimum: 0.1, maximum: 10, step: 0.1 },
  { key: 'albuminGlobulinRatio', label: 'Albumin/globulin ratio', unit: 'ratio', minimum: 0.05, maximum: 5, step: 0.01 },
];

export const ModelTestingDashboard: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const [liverForm, setLiverForm] = useState<LiverInput>(LIVER_PROFILES[0].values);
  const [connection, setConnection] = useState<'checking' | 'online' | 'offline'>('checking');
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const checkConnection = async () => {
    setConnection('checking');
    try {
      const response = await fetch('/api/health', { cache: 'no-store' });
      if (!response.ok) throw new Error();
      setConnection('online');
    } catch {
      setConnection('offline');
    }
  };

  useEffect(() => {
    checkConnection();
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'xgboost-liver-ilpd', ...liverForm }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Prediction request failed.');
      setResult(payload);
      setConnection('online');
    } catch (requestError) {
      setResult(null);
      setError(requestError instanceof Error ? requestError.message : 'Prediction request failed.');
      setConnection('offline');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EDEFEE] text-[#41403C] font-['Roboto',sans-serif]">
      <header className="bg-[#41403C] text-white border-b-4 border-[#D08856]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button type="button" onClick={onExit} className="w-10 h-10 rounded-xl border border-white/20 hover:bg-white/10 flex items-center justify-center cursor-pointer" aria-label="Back to clinical portal">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2 text-[#E8B995] text-[11px] font-bold uppercase tracking-[0.18em]">
                <FlaskConical className="w-4 h-4" /> Independent validation workspace
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold mt-1">ML Model Testing Dashboard</h1>
              <p className="text-white/65 text-sm mt-1">Test the locally hosted ILPD liver XGBoost model.</p>
            </div>
          </div>
          <button type="button" onClick={checkConnection} className="self-start sm:self-auto flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-white/10">
            <span className={`w-2 h-2 rounded-full ${connection === 'online' ? 'bg-emerald-400' : connection === 'offline' ? 'bg-red-400' : 'bg-amber-300 animate-pulse'}`} />
            {connection === 'online' ? 'API connected' : connection === 'offline' ? 'API unavailable' : 'Checking API'}
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7">
        <div className="bg-[#FAF2EB] border border-[#EACAB2] rounded-2xl px-4 py-3 flex gap-3 items-start mb-6">
          <ShieldAlert className="w-5 h-5 text-[#A65B27] shrink-0 mt-0.5" />
          <p className="text-[13px] leading-relaxed text-[#6F4A31]"><strong>Testing environment only.</strong> Inputs should be synthetic or de-identified. Scores measure similarity to dataset labels and are not diagnostic probabilities.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.82fr)] gap-6 items-start">
          <form onSubmit={submit} className="bg-white border border-[#D4D8D5] rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 sm:px-6 py-5 border-b border-[#D4D8D5] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">Inference inputs</h2>
                <p className="text-sm text-[#6F6D68] mt-1">Load a synthetic case or set every feature manually.</p>
              </div>
              <Server className="w-5 h-5 text-[#D08856]" />
            </div>

            <div className="p-5 sm:p-6">
              <div className="mb-6 rounded-xl border border-[#D4D8D5] bg-[#F7F8F7] px-3.5 py-3">
                <div className="text-[11px] font-bold text-[#6F6D68] uppercase tracking-wide">Active model</div>
                <div className="mt-1 text-sm font-semibold">XGBoost — ILPD liver disease screening</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                {LIVER_PROFILES.map(profile => (
                  <button key={profile.name} type="button" onClick={() => { setLiverForm(profile.values); setResult(null); setError(null); }} className="text-left border border-[#D4D8D5] rounded-xl p-3 hover:border-[#D08856] hover:bg-[#FAF2EB] transition-colors cursor-pointer">
                    <span className="block text-[13px] font-bold">{profile.name}</span>
                    <span className="block text-[11px] text-[#6F6D68] mt-0.5">{profile.description}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-[12px] font-bold text-[#6F6D68] uppercase tracking-wide">
                  Gender
                  <select value={liverForm.gender} onChange={event => setLiverForm(current => ({ ...current, gender: event.target.value as 'female' | 'male' }))} className="mt-1.5 w-full bg-[#F7F8F7] border border-[#D4D8D5] rounded-xl px-3.5 py-2.5 text-sm text-[#41403C] focus:outline-none focus:ring-2 focus:ring-[#D08856]/40">
                    <option value="female">Female</option><option value="male">Male</option>
                  </select>
                </label>
                {LIVER_FIELDS.map(field => (
                  <label key={field.key} className="text-[12px] font-bold text-[#6F6D68] uppercase tracking-wide">
                    {field.label} <span className="normal-case font-normal">({field.unit})</span>
                    <input type="number" required min={field.minimum} max={field.maximum} step={field.step || 1} value={liverForm[field.key]} onChange={event => setLiverForm(current => ({ ...current, [field.key]: Number(event.target.value) }))} className="mt-1.5 w-full bg-[#F7F8F7] border border-[#D4D8D5] rounded-xl px-3.5 py-2.5 text-sm text-[#41403C] focus:outline-none focus:ring-2 focus:ring-[#D08856]/40" />
                  </label>
                ))}
              </div>

              <button type="submit" disabled={submitting || connection === 'offline'} className="mt-6 w-full rounded-xl bg-[#41403C] hover:bg-[#2F2E2B] disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 px-4 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors">
                {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4 text-[#E8B995]" />}
                {submitting ? 'Running inference…' : 'Run model inference'}
              </button>
            </div>
          </form>

          <section className="bg-white border border-[#D4D8D5] rounded-2xl shadow-sm overflow-hidden lg:sticky lg:top-6" aria-live="polite">
            <div className="px-5 sm:px-6 py-5 border-b border-[#D4D8D5]">
              <h2 className="text-lg font-bold">Prediction output</h2>
              <p className="text-sm text-[#6F6D68] mt-1">Ranked normalized class scores from the backend.</p>
            </div>

            <div className="p-5 sm:p-6">
              {error && <div className="rounded-xl bg-[#FDF1EF] border border-[#F5C2BA] text-[#AA210F] p-4 text-sm">{error}</div>}

              {!result && !error && (
                <div className="min-h-64 flex flex-col items-center justify-center text-center px-6">
                  <div className="w-14 h-14 rounded-2xl bg-[#EDEFEE] flex items-center justify-center mb-4"><FlaskConical className="w-6 h-6 text-[#6F6D68]" /></div>
                  <h3 className="font-bold">Ready for a test run</h3>
                  <p className="text-sm text-[#6F6D68] mt-1 max-w-xs">Submit the synthetic input vector to see model classes and response metadata.</p>
                </div>
              )}

              {result && (
                <div>
                  <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold mb-5">
                    <CheckCircle2 className="w-4 h-4" /> Inference completed successfully
                  </div>

                  <div className="space-y-4">
                    {result.scores.filter(item => item.name === 'Liver disease label').map(item => (
                      <div key={item.name}>
                        <div className="flex justify-between gap-4 text-sm mb-1.5">
                          <span className="font-bold">{item.name}</span>
                          <span className="font-mono font-bold">{item.score}%</span>
                        </div>
                        <div className="h-2.5 bg-[#EDEFEE] rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-[#D08856]" style={{ width: `${item.score}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className={`mt-5 rounded-xl border px-4 py-3 ${result.prediction === 'Liver disease label' ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-emerald-300 bg-emerald-50 text-emerald-800'}`}>
                    <div className="text-sm font-bold">
                      {result.prediction === 'Liver disease label' ? 'Liver disease possible' : 'Liver disease unlikely'}
                    </div>
                    <div className="mt-1 text-[11px] opacity-80">Screening result only — clinical assessment is required for diagnosis.</div>
                  </div>

                  {result.model.metrics && <div className="mt-4 rounded-xl bg-[#F7F8F7] border border-[#D4D8D5] p-4">
                    <div className="text-xs font-bold mb-2">Model performance</div>
                    <div className="text-xs">
                      <span>Accuracy <strong>{(result.model.metrics.accuracy * 100).toFixed(1)}%</strong></span>
                    </div>
                  </div>}

                  <div className="mt-5 rounded-2xl border border-[#D4D8D5] bg-white overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#D4D8D5]">
                      <h3 className="text-sm font-bold">Why did the model make this prediction?</h3>
                      <p className="mt-1 text-[11px] text-[#6F6D68]">Top patient-specific TreeSHAP contributors, ordered by influence.</p>
                    </div>
                    {result.explanation.status === 'available' ? (
                      <div className="p-4 space-y-3">
                        {result.explanation.contributors.map((item, index, items) => {
                          const maximum = Math.max(...items.map(contributor => Math.abs(contributor.shapValue)), 0.000001);
                          const towardRisk = item.direction === 'increases_prediction';
                          return (
                            <div key={item.feature}>
                              <div className="flex items-start justify-between gap-3 text-xs">
                                <div>
                                  <span className="font-bold">{item.displayName}</span>
                                  <span className="ml-2 font-mono text-[#6F6D68]">{String(item.value)}</span>
                                </div>
                                <span className={towardRisk ? 'text-[#A65B27]' : 'text-emerald-700'}>
                                  {towardRisk ? '↑ toward liver-risk label' : '↓ away from liver-risk label'}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 bg-[#EDEFEE] rounded-full overflow-hidden">
                                <div className={`h-full rounded-full ${towardRisk ? 'bg-[#D08856]' : 'bg-emerald-500'}`} style={{ width: `${Math.max(4, Math.abs(item.shapValue) / maximum * 100)}%` }} />
                              </div>
                            </div>
                          );
                        })}
                        <p className="pt-1 text-[10px] leading-relaxed text-[#6F6D68]">Contributions are relative effects on raw model log-odds—not percentage changes, medical causes, or proof of diagnosis.</p>
                      </div>
                    ) : (
                      <p className="p-4 text-xs text-[#6F6D68]">The prediction succeeded, but its SHAP explanation is temporarily unavailable.</p>
                    )}
                  </div>

                  <div className="mt-5 rounded-2xl border border-[#EACAB2] bg-[#FAF2EB] overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#EACAB2] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-[#8A4A1C]">
                        <Sparkles className="w-4 h-4" />
                        <h3 className="text-sm font-bold">AI transcript</h3>
                      </div>
                      <span className="text-[10px] uppercase tracking-wider font-mono text-[#A65B27]">120 words max</span>
                    </div>
                    <p className="px-4 py-4 text-[13px] leading-relaxed text-[#6F4A31]">{result.aiTranscript}</p>
                    <div className="px-4 pb-3 text-[10px] text-[#8A6A53]">
                      {result.aiTranscriptStatus === 'generated'
                        ? 'Generated by OpenAI from de-identified inputs, model scores, and TreeSHAP factors.'
                        : 'OpenAI generation is not currently active.'}
                    </div>
                  </div>

                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
