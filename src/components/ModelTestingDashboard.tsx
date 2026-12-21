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

const scoreLevel = (score: number) => score >= 70 ? 'High similarity' : score >= 40 ? 'Medium similarity' : 'Low similarity';

export const ModelTestingDashboard: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const [liverForm, setLiverForm] = useState<LiverInput>(LIVER_PROFILES[0].values);
  const [connection, setConnection] = useState<'checking' | 'online' | 'offline'>('checking');
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const topScore = result?.scores.reduce((top, current) => current.score > top.score ? current : top, result.scores[0]);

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
    <div className="min-h-screen bg-[#F4F1EC] text-[#3F3B37] font-['Roboto',sans-serif]">
      <header className="bg-[#3F3B37] text-white border-b border-[#3F3B37]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button type="button" onClick={onExit} className="w-10 h-10 rounded-xl border border-white/20 hover:bg-white/10 hover:-translate-y-px transition-transform flex items-center justify-center cursor-pointer" aria-label="Back to clinical portal">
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
          <button type="button" onClick={checkConnection} className="self-start sm:self-auto flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold cursor-pointer hover:bg-white/10 hover:-translate-y-px transition-transform">
            <span className={`w-2 h-2 rounded-full ${connection === 'online' ? 'bg-[#2A9D8F]' : connection === 'offline' ? 'bg-[#E9A23B]' : 'bg-[#E9A23B] animate-pulse'}`} />
            {connection === 'online' ? 'API connected' : connection === 'offline' ? 'API unavailable' : 'Checking API'}
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7">
        <div className="bg-[#F8F5F0] border border-[#D8D1C8] rounded-2xl px-4 py-3 flex gap-3 items-start mb-6 shadow-[0_4px_16px_rgba(63,59,55,0.04)]">
          <ShieldAlert className="w-5 h-5 text-[#C9783F] shrink-0 mt-0.5" />
          <p className="text-[13px] leading-relaxed text-[#5C5650]"><strong>Testing environment only.</strong> Inputs should be synthetic or de-identified. Scores measure similarity to dataset labels and are not diagnostic probabilities.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.82fr)] gap-6 items-start">
          <form onSubmit={submit} className="bg-white border border-[#D8D1C8] rounded-2xl shadow-[0_4px_16px_rgba(63,59,55,0.06)] overflow-hidden">
            <div className="px-5 sm:px-6 py-5 border-b border-[#D8D1C8] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">Inference inputs</h2>
                <p className="text-sm text-[#6F6D68] mt-1">Load a synthetic case or set every feature manually.</p>
              </div>
              <Server className="w-5 h-5 text-[#C9783F]" />
            </div>

            <div className="p-5 sm:p-6">
              <div className="mb-6 rounded-2xl border border-[#D8D1C8] bg-[#F8F5F0] px-3.5 py-3">
                <div className="text-[11px] font-bold text-[#6F6D68] uppercase tracking-wide">Active model</div>
                <div className="mt-1 text-sm font-semibold">XGBoost — ILPD liver disease screening</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                {LIVER_PROFILES.map(profile => (
                  <button key={profile.name} type="button" onClick={() => { setLiverForm(profile.values); setResult(null); setError(null); }} className="text-left border border-[#D8D1C8] rounded-2xl p-3 hover:border-[#C9783F] hover:bg-[#F8F5F0] hover:-translate-y-0.5 transition-all cursor-pointer">
                    <span className="block text-[13px] font-bold">{profile.name}</span>
                    <span className="block text-[11px] text-[#6F6D68] mt-0.5">{profile.description}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-[12px] font-bold text-[#6F6D68] uppercase tracking-wide">
                  Gender
                  <select value={liverForm.gender} onChange={event => setLiverForm(current => ({ ...current, gender: event.target.value as 'female' | 'male' }))} className="mt-1.5 w-full bg-[#F8F5F0] border border-[#D8D1C8] rounded-xl px-3.5 py-2.5 text-sm text-[#3F3B37] focus:outline-none focus:ring-2 focus:ring-[#C9783F]/40 focus:border-[#C9783F]">
                    <option value="female">Female</option><option value="male">Male</option>
                  </select>
                </label>
                {LIVER_FIELDS.map(field => (
                  <label key={field.key} className="text-[12px] font-bold text-[#6F6D68] uppercase tracking-wide">
                    {field.label} <span className="normal-case font-normal">({field.unit})</span>
                    <input type="number" required min={field.minimum} max={field.maximum} step={field.step || 1} value={liverForm[field.key]} onChange={event => setLiverForm(current => ({ ...current, [field.key]: Number(event.target.value) }))} className="mt-1.5 w-full bg-[#F8F5F0] border border-[#D8D1C8] rounded-xl px-3.5 py-2.5 text-sm text-[#3F3B37] focus:outline-none focus:ring-2 focus:ring-[#C9783F]/40 focus:border-[#C9783F]" />
                  </label>
                ))}
              </div>
              
              <button type="submit" disabled={submitting || connection === 'offline'} className="mt-6 w-full rounded-xl bg-neutral-900 hover:bg-black hover:-translate-y-px disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 px-4 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all">
                {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4 text-white" />}
                {submitting ? 'Running inference…' : 'Run model inference'}
              </button>
            </div>
          </form>

          <section className="bg-white border border-[#D8D1C8] rounded-2xl shadow-[0_4px_16px_rgba(63,59,55,0.06)] overflow-hidden lg:sticky lg:top-6" aria-live="polite">
            <div className="px-5 sm:px-6 py-5 border-b border-[#D8D1C8]">
              <h2 className="text-lg font-bold">Prediction output</h2>
              <p className="text-sm text-[#6F6D68] mt-1">Ranked normalized class scores from the backend.</p>
            </div>

            <div className="p-5 sm:p-6">
              {error && <div className="rounded-2xl bg-[#F8F5F0] border border-[#D8D1C8] text-[#8A4A1C] p-4 text-sm">{error}</div>}

              {submitting && (
                <div className="space-y-4" aria-label="Loading prediction">
                  <div className="h-24 rounded-2xl bg-[#F0ECE6] animate-pulse motion-reduce:animate-none" />
                  <div className="h-4 rounded bg-[#F0ECE6] animate-pulse motion-reduce:animate-none" />
                  <div className="h-12 rounded bg-[#F0ECE6] animate-pulse motion-reduce:animate-none" />
                </div>
              )}

              {!result && !error && !submitting && (
                <div className="min-h-64 flex flex-col items-center justify-center text-center px-6">
                  <div className="w-14 h-14 rounded-2xl bg-[#F8F5F0] flex items-center justify-center mb-4"><FlaskConical className="w-6 h-6 text-[#6F6D68]" /></div>
                  <h3 className="font-bold">Ready for a test run</h3>
                  <p className="text-sm text-[#6F6D68] mt-1 max-w-xs">Submit the synthetic input vector to see model classes and response metadata.</p>
                </div>
              )}

              {result && (
                <div>
                  <div className="flex items-center gap-2 text-[#2A9D8F] bg-[#EEF8F6] border border-[#B9E4DD] rounded-2xl px-3.5 py-2.5 text-xs font-semibold mb-5">
                    <CheckCircle2 className="w-4 h-4" /> Inference completed successfully
                  </div>

                  {topScore && (
                    <div className="mb-5 rounded-2xl border border-[#D8D1C8] bg-[#F8F5F0] p-4">
                      <div className="text-[11px] font-bold uppercase tracking-wide text-[#6F6D68]">Top prediction</div>
                      <div className="mt-2 flex items-start justify-between gap-4">
                        <div>
                          <div className="text-base font-bold text-[#3F3B37]">{topScore.name}</div>
                          <div className="mt-1 text-xs text-[#6F6D68]">{result.model.type}</div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="text-2xl font-bold text-[#C9783F]">{topScore.score}%</div>
                          <div className="text-[11px] font-semibold text-[#C9783F]">{scoreLevel(topScore.score)}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-4">
                    {result.scores.map(item => (
                      <div key={item.name}>
                        <div className="flex justify-between gap-4 text-sm mb-1.5">
                          <span className="font-bold">{item.name}</span>
                          <span className="font-mono font-bold tabular-nums">{item.score}%</span>
                        </div>
                        <div className="h-2.5 bg-[#E8E3DC] rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none ${item.name === topScore?.name ? 'bg-[#C9783F]' : 'bg-[#9B958D]'}`} style={{ width: `${item.score}%` }} />
                        </div>
                        <div className="mt-1 text-[11px] font-semibold text-[#6F6D68]">{scoreLevel(item.score)}</div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 rounded-2xl border border-[#D8D1C8] bg-[#F8F5F0] px-4 py-3">
                    <div className="text-sm font-bold text-[#3F3B37]">{scoreLevel(topScore?.score || 0)}</div>
                    <div className="mt-1 text-[11px] text-[#6F6D68]">Screening result only — clinical assessment is required for diagnosis.</div>
                  </div>

                  {result.model.metrics && <div className="mt-4 rounded-2xl bg-[#F8F5F0] border border-[#D8D1C8] p-4">
                    <div className="text-xs font-bold mb-2">Model performance</div>
                    <div className="text-xs tabular-nums">
                      <span>Accuracy <strong>{(result.model.metrics.accuracy * 100).toFixed(1)}%</strong></span>
                    </div>
                  </div>}

                  <div className="mt-5 rounded-2xl border border-[#D8D1C8] bg-white overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#D8D1C8]">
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
                                  <span className="ml-2 font-mono tabular-nums text-[#6F6D68]">{String(item.value)}</span>
                                </div>
                                <span className={towardRisk ? 'text-[#C9783F]' : 'text-[#2A9D8F]'}>
                                  {towardRisk ? '↑ toward predicted class' : '↓ away from predicted class'}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 bg-[#E8E3DC] rounded-full overflow-hidden">
                                <div className={`h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none ${towardRisk ? 'bg-[#C9783F]' : 'bg-[#2A9D8F]'}`} style={{ width: `${Math.max(4, Math.abs(item.shapValue) / maximum * 100)}%` }} />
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

                  <div className="mt-5 rounded-2xl border border-[#D8D1C8] bg-[#F8F5F0] overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#D8D1C8] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-[#C9783F]">
                        <Sparkles className="w-4 h-4" />
                        <h3 className="text-sm font-bold">AI summary (not a diagnosis)</h3>
                      </div>
                      <span className="text-[10px] uppercase tracking-wider font-mono text-[#6F6D68]">120 words max</span>
                    </div>
                    <p className="px-4 py-4 text-[13px] leading-relaxed text-[#5C5650]">{result.aiTranscript}</p>
                    <div className="px-4 pb-3 text-[10px] text-[#6F6D68]">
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
