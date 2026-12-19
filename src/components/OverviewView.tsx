import React from 'react';
import { ConditionId, PatientData, AuthUser, ActiveTab } from '../types';
import { CONDITIONS_DATA } from '../data/clinicalData';
import { computeRiskForCondition } from '../utils/riskCalculator';
import { 
  Dna, 
  Activity, 
  ShieldAlert, 
  ArrowRight, 
  Layers,
  FlaskConical
} from 'lucide-react';

interface OverviewViewProps {
  patient: PatientData;
  conditionId: ConditionId;
  onSelectCondition: (cond: ConditionId) => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onOrderTests: (testName: string) => void;
  onReferral: () => void;
  onExportReport: () => void;
  currentUser?: AuthUser | null;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  patient,
  conditionId,
  onSelectCondition,
  onNavigateTab,
  currentUser,
}) => {
  const conditionDetail = CONDITIONS_DATA[conditionId] || CONDITIONS_DATA.cad;
  const calculated = computeRiskForCondition(patient, conditionId);

  // Cross-condition comparison list
  const allConditions: ConditionId[] = ['cad', 't2d', 'alzheimers'];
  const conditionSummaries = allConditions.map(cId => ({
    id: cId,
    info: CONDITIONS_DATA[cId],
    calc: computeRiskForCondition(patient, cId),
  }));

  return (
    <div className="flex flex-col gap-8 w-full max-w-[1280px] mx-auto pb-12 animate-in fade-in duration-200 font-[var(--font-sans)]">
      {/* Header with Condition Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-status-amber)]">
              Overview Dashboard
            </span>
            <span className="text-[12px] text-[var(--color-text-muted)]">
              Patient: <strong className="text-[var(--color-text)]">{patient.name}</strong> ({patient.id})
            </span>
          </div>
          <h1 className="text-[24px] md:text-[28px] font-bold text-[var(--color-text)] tracking-tight leading-tight">
            Comprehensive Genomic Risk Profile
          </h1>
        </div>

        {/* Condition Selector */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[var(--color-surface)] p-1 rounded-2xl border border-[var(--color-border)]">
          {allConditions.map((cId) => {
            const isSelected = cId === conditionId;
            const cInfo = CONDITIONS_DATA[cId];
            return (
              <button
                key={cId}
                onClick={() => onSelectCondition(cId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--color-text)] text-white shadow-2xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-background)]'
                }`}
              >
                <span>{cInfo.condition.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Multi-Condition At-A-Glance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {conditionSummaries.map(({ id, info, calc }) => {
          const isSelected = id === conditionId;
          const isHigh = calc.riskLevel === 'HIGH';
          const isElevated = calc.riskLevel === 'ELEVATED';

          return (
            <button
              key={id}
              onClick={() => onSelectCondition(id)}
              className={`p-4 rounded-2xl text-left border shadow-[0_4px_16px_rgba(63,59,55,0.06)] transition-all hover:-translate-y-0.5 cursor-pointer ${
                isSelected
                  ? isHigh
                    ? 'bg-[var(--color-surface)] border-[var(--color-status-red)] ring-2 ring-[var(--color-status-red)]/20'
                    : isElevated
                    ? 'bg-[var(--color-surface)] border-[var(--color-status-amber)] ring-2 ring-[var(--color-status-amber)]/20'
                    : 'bg-[var(--color-surface)] border-[var(--color-status-teal)] ring-2 ring-[var(--color-status-teal)]/20'
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-accent)] hover:bg-[var(--color-background)]'
              }`}
            >
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-bold text-[var(--color-text)]">
                  {info.condition.shortName}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                    isHigh
                      ? 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-status-red)]'
                      : isElevated
                      ? 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-status-amber)]'
                      : 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-status-teal)]'
                  }`}
                >
                  {calc.riskLevel}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="text-2xl font-black text-[var(--color-text)] tabular-nums">
                  {calc.scorePercent}%
                </span>
                <span className="text-[11px] text-[var(--color-text-muted)] font-light">Lifetime Susceptibility</span>
              </div>
              <div className="w-full bg-[var(--color-border)] h-1.5 rounded-full overflow-hidden mb-2">
                <div
                  className={`h-full rounded-full ${
                    isHigh ? 'bg-[var(--color-status-red)]' : isElevated ? 'bg-[var(--color-status-amber)]' : 'bg-[var(--color-status-teal)]'
                  }`}
                  style={{ width: `${calc.scorePercent}%` }}
                />
              </div>
              <p className="text-[11px] text-[var(--color-text-muted)] line-clamp-2">
                {info.condition.primaryDriversText}
              </p>
            </button>
          );
        })}
      </div>

      {/* Executive Risk Card for Active Condition */}
      <section className={`bg-[var(--color-surface)] border border-[var(--color-border)] border-t-4 rounded-2xl p-5 md:p-6 shadow-[0_4px_16px_rgba(63,59,55,0.06)] transition-all ${calculated.riskLevel === 'HIGH' ? 'border-t-[var(--color-status-red)]' : calculated.riskLevel === 'ELEVATED' ? 'border-t-[var(--color-status-amber)]' : 'border-t-[var(--color-status-teal)]'}`}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-[var(--color-accent)]">verified</span>
            <h2 className="text-[18px] md:text-[20px] font-bold text-[var(--color-text)]">
              Executive Assessment: {conditionDetail.condition.name}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                calculated.riskLevel === 'HIGH'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-status-red)]'
                  : calculated.riskLevel === 'ELEVATED'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-status-amber)]'
                  : 'bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-status-teal)]'
              }`}
            >
              {calculated.riskLevel} CLINICAL SUSCEPTIBILITY ({calculated.scorePercent}%)
            </span>
          </div>
        </div>

        {/* Synergistic Impact Callout */}
        <div className="bg-[var(--color-background)] border border-[var(--color-status-amber)] rounded-2xl p-4 mb-6 flex items-start gap-3.5">
          <div className="p-2 rounded-lg bg-[var(--color-surface)] text-[var(--color-accent)] shrink-0 mt-0.5 border border-[var(--color-status-amber)]">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-[14px] text-[var(--color-text)] mb-1">
              Synergistic Risk Factor Acceleration
            </h3>
            <p className="text-[13px] text-[var(--color-text)] leading-relaxed">
              {calculated.synergisticNote}
            </p>
          </div>
        </div>

        {/* 3 Metric Summary Blocks */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[var(--color-border)] pt-5">
          {/* PRS Box */}
          <div className="bg-[var(--color-background)] p-4 rounded-2xl border border-[var(--color-border)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Polygenic Susceptibility
                </span>
                <Dna className="w-4 h-4 text-[var(--color-accent)]" />
              </div>
              <div className="text-3xl font-black text-[var(--color-text)] mt-1 tabular-nums">
                {conditionDetail.condition.prsPercentile}th
              </div>
              <p className="text-[12px] text-[var(--color-text-muted)] mt-1">
                Top {100 - conditionDetail.condition.prsPercentile}% highest genomic tier.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('genetic')}
              className="mt-3 text-xs font-bold text-[var(--color-accent)] hover:text-[var(--color-accent-hover)] flex items-center gap-1 group cursor-pointer"
            >
              <span>Explore Genetic Risk (PRS)</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* Biomarkers Box */}
          <div className="bg-[var(--color-background)] p-4 rounded-2xl border border-[var(--color-border)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Modifiable Biomarkers
                </span>
                <Activity className="w-4 h-4 text-[var(--color-status-amber)]" />
              </div>
              <div className="text-3xl font-black text-[var(--color-text)] mt-1 tabular-nums">
                {patient.ldl} <span className="text-xs font-normal text-[var(--color-text-muted)]">mg/dL LDL</span>
              </div>
              <p className="text-[12px] text-[var(--color-text-muted)] mt-1">
                BP {patient.systolicBp}/{patient.diastolicBp} mmHg • ApoB/A1: {patient.apobApoa1Ratio}
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('modifiable')}
              className="mt-3 text-xs font-bold text-[var(--color-accent)] hover:text-[var(--color-accent-hover)] flex items-center gap-1 group cursor-pointer"
            >
              <span>Analyze Modifiable Factors</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {/* Pharmacogenomics Box */}
          <div className="bg-[var(--color-background)] p-4 rounded-2xl border border-[var(--color-border)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Drug Testing Results
                </span>
                <FlaskConical className="w-4 h-4 text-[var(--color-accent)]" />
              </div>
              <div className="text-3xl font-black text-[var(--color-text)] mt-1 tabular-nums">
                6 <span className="text-xs font-normal text-[var(--color-text-muted)]">Tested Assays</span>
              </div>
              <p className="text-[12px] text-[var(--color-text-muted)] mt-1">
                4 Positively Reacting • 2 Genomic Alerts (SLCO1B1 &amp; CYP2C19)
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('drug-testing')}
              className="mt-3 text-xs font-bold text-[var(--color-text)] hover:text-[var(--color-accent)] flex items-center gap-1 group cursor-pointer"
            >
              <span>View Drug Reaction Analytics</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* Quick Navigation Cards to Dedicated Sub-Pages */}
      <div>
        <h3 className="text-[18px] font-bold text-[var(--color-text)] mb-3">
          Dedicated Clinical Deep-Dive Pages
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => onNavigateTab('genetic')}
            className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-accent)] hover:shadow-[0_4px_16px_rgba(63,59,55,0.06)] hover:-translate-y-0.5 transition-all text-left group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--color-background)] text-[var(--color-accent)] border border-[var(--color-status-amber)] flex items-center justify-center mb-3 group-hover:bg-[var(--color-accent)] group-hover:text-white transition-colors">
              <Dna className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-[var(--color-text)] mb-1">Genetic Risk (PRS)</h4>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              In-depth PRS percentile curves, hereditary variants (9p21, ApoE, TCF7L2), and locus breakdown.
            </p>
          </button>

          <button
            onClick={() => onNavigateTab('modifiable')}
            className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-accent)] hover:shadow-[0_4px_16px_rgba(63,59,55,0.06)] hover:-translate-y-0.5 transition-all text-left group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--color-background)] text-[var(--color-accent)] border border-[var(--color-status-amber)] flex items-center justify-center mb-3 group-hover:bg-[var(--color-accent)] group-hover:text-white transition-colors">
              <Activity className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-[var(--color-text)] mb-1">Modifiable Factors</h4>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Full biomarker metrics and interactive "What-If" simulator for blood pressure and lipid targets.
            </p>
          </button>

          <button
            onClick={() => onNavigateTab('prevention')}
            className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-text)] hover:shadow-[0_4px_16px_rgba(63,59,55,0.06)] hover:-translate-y-0.5 transition-all text-left group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--color-background)] text-[var(--color-text)] border border-[var(--color-border)] flex items-center justify-center mb-3 group-hover:bg-[var(--color-text)] group-hover:text-white transition-colors">
              <Layers className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-[var(--color-text)] mb-1">Prevention Matrix</h4>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              3-Pillar prevention checklist (Lifestyle, Screening, Medical) with guideline-backed goals.
            </p>
          </button>

          <button
            onClick={() => onNavigateTab('drug-testing')}
            className="p-4 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-accent)] hover:shadow-[0_4px_16px_rgba(63,59,55,0.06)] hover:-translate-y-0.5 transition-all text-left group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--color-background)] text-[var(--color-accent)] border border-[var(--color-status-amber)] flex items-center justify-center mb-3 group-hover:bg-[var(--color-accent)] group-hover:text-white transition-colors">
              <FlaskConical className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-[var(--color-text)] mb-1">Drug Testing Results</h4>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Check positive vs. negative adverse reaction rates, genetic clearance profiles, and CPIC dosing.
            </p>
          </button>
        </div>
      </div>
    </div>
  );
};
