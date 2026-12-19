import React, { useState, useEffect } from 'react';
import { ConditionId, PatientData, SubSection } from '../types';
import { CONDITIONS_DATA } from '../data/clinicalData';
import { computeRiskForCondition } from '../utils/riskCalculator';
import { Check, CheckCircle2, AlertTriangle, ArrowRight, Activity, Dna, ShieldAlert, Sparkles, Plus, Stethoscope } from 'lucide-react';

interface GenomicAssessmentViewProps {
  patient: PatientData;
  conditionId: ConditionId;
  onSelectCondition: (cond: ConditionId) => void;
  onOrderTests: (testName: string) => void;
  onReferral: () => void;
  onExportReport: () => void;
  activeSubSection?: SubSection;
}

export const GenomicAssessmentView: React.FC<GenomicAssessmentViewProps> = ({
  patient,
  conditionId,
  onSelectCondition,
  onOrderTests,
  onReferral,
  onExportReport,
  activeSubSection = 'overview',
}) => {
  const conditionDetail = CONDITIONS_DATA[conditionId] || CONDITIONS_DATA.cad;
  const calculated = computeRiskForCondition(patient, conditionId);

  // Local checklist state for prevention matrix
  const [completedItems, setCompletedItems] = useState<Record<string, boolean>>({
    'cad-l1': true,
    't2d-l1': true,
  });

  const toggleItem = (id: string) => {
    setCompletedItems(prev => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Scroll to targeted subsection when clicked from left sidebar
  useEffect(() => {
    if (!activeSubSection) return;

    if (activeSubSection === 'overview') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const sectionIdMap: Record<SubSection, string> = {
      overview: 'overview-section',
      genetic: 'genetic-section',
      modifiable: 'modifiable-section',
      prevention: 'prevention-section',
      'drug-testing': 'drug-testing-section',
    };

    const targetId = sectionIdMap[activeSubSection];
    if (targetId) {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Visual focus pulse ring
        el.classList.add('ring-3', 'ring-[var(--color-status-teal)]', 'ring-offset-2');
        const timer = setTimeout(() => {
          el.classList.remove('ring-3', 'ring-[var(--color-status-teal)]', 'ring-offset-2');
        }, 1800);
        return () => clearTimeout(timer);
      }
    }
  }, [activeSubSection]);

  return (
    <div className="flex flex-col gap-8 w-full max-w-[1280px] mx-auto pb-12 font-[var(--font-sans)]">
      {/* Top Disclaimer Banner */}
      <div className="bg-[var(--color-background)] border border-[var(--color-border)] rounded-2xl p-3.5 flex items-start gap-3 shadow-[0_4px_16px_rgba(63,59,55,0.04)]">
        <span className="material-symbols-outlined text-[var(--color-accent)] text-[20px] mt-0.5 shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>
          info
        </span>
        <p className="font-[var(--font-sans)] text-[13px] text-[var(--color-text-muted)] leading-relaxed">
          <strong className="font-semibold text-[var(--color-text)]">Clinical Decision Support Framework Only.</strong> This report provides a probabilistic risk assessment based on genomic markers and clinical data. It is not a definitive diagnosis and must be reviewed with a board-certified physician or genetic counselor.
        </p>
      </div>

      {/* Condition Switcher Tabs (For fast desktop/mobile condition switching) */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--color-surface)] p-1 rounded-2xl border border-[var(--color-border)] overflow-x-auto">
        <button
          onClick={() => onSelectCondition('cad')}
          className={`px-4 py-2 text-[14px] font-medium rounded-t-lg transition-all flex items-center gap-2 border-b-2 ${
            conditionId === 'cad'
              ? 'border-[var(--color-text)] text-white bg-[var(--color-text)] font-semibold shadow-2xs'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-background)]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">monitor_heart</span>
          Coronary Artery Disease (CAD)
        </button>
        <button
          onClick={() => onSelectCondition('t2d')}
          className={`px-4 py-2 text-[14px] font-medium rounded-t-lg transition-all flex items-center gap-2 border-b-2 ${
            conditionId === 't2d'
              ? 'border-[var(--color-text)] text-white bg-[var(--color-text)] font-semibold shadow-2xs'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-background)]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">restaurant</span>
          Type 2 Diabetes (T2D)
        </button>
        <button
          onClick={() => onSelectCondition('alzheimers')}
          className={`px-4 py-2 text-[14px] font-medium rounded-t-lg transition-all flex items-center gap-2 border-b-2 ${
            conditionId === 'alzheimers'
              ? 'border-[var(--color-text)] text-white bg-[var(--color-text)] font-semibold shadow-2xs'
              : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-background)]'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">psychology</span>
          Alzheimer's / ApoE4
        </button>
      </div>

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-[var(--font-sans)] text-[24px] md:text-[32px] font-bold text-[var(--color-text)] tracking-tight leading-tight">
            {conditionDetail.condition.name}
          </h1>
          <p className="font-[var(--font-sans)] text-[15px] text-[var(--color-text-muted)] mt-1">
            Patient ID: {patient.id} • Generated: {patient.dateGenerated} • Assessment {patient.assessmentVersion}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onExportReport}
            className="hidden sm:flex items-center gap-2 px-3.5 py-2 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl text-[13px] font-medium text-[var(--color-text)] hover:bg-[var(--color-background)] hover:-translate-y-0.5 transition-all shadow-[0_4px_16px_rgba(63,59,55,0.04)]"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
            Print Report
          </button>
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border bg-[var(--color-surface)] text-[var(--color-text)] ${calculated.riskLevel === 'HIGH' ? 'border-[var(--color-status-red)]' : calculated.riskLevel === 'ELEVATED' ? 'border-[var(--color-status-amber)]' : 'border-[var(--color-status-teal)]'}`}>
            <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              {calculated.riskLevel === 'HIGH' ? 'warning' : calculated.riskLevel === 'ELEVATED' ? 'emergency' : 'info'}
            </span>
            <span className="font-[var(--font-sans)] text-[13px] font-bold tracking-wider uppercase">
              Calculated Risk: {calculated.riskLevel}
            </span>
          </div>
        </div>
      </div>

      {/* Executive Assessment Card */}
      <section
        id="overview-section"
        className={`scroll-mt-24 bg-[var(--color-surface)] border border-[var(--color-border)] border-t-4 rounded-2xl p-5 md:p-6 shadow-[0_4px_16px_rgba(63,59,55,0.06)] transition-all ${calculated.riskLevel === 'HIGH' ? 'border-t-[var(--color-status-red)]' : calculated.riskLevel === 'ELEVATED' ? 'border-t-[var(--color-status-amber)]' : 'border-t-[var(--color-status-teal)]'}`}
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="font-[var(--font-sans)] text-[20px] md:text-[24px] font-bold text-[var(--color-text)]">
              {conditionDetail.condition.name} Assessment
            </h2>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold bg-[var(--color-surface)] text-[var(--color-text)] border ${calculated.riskLevel === 'HIGH' ? 'border-[var(--color-status-red)]' : calculated.riskLevel === 'ELEVATED' ? 'border-[var(--color-status-amber)]' : 'border-[var(--color-status-teal)]'}`}>
            <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              warning
            </span>
            {calculated.riskLevel} Risk Profile
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="font-[var(--font-sans)] text-[12px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-1">
              Primary Drivers
            </p>
            <p className="font-[var(--font-sans)] text-[15px] text-[var(--color-text)] font-medium leading-normal">
              {calculated.primaryDrivers}
            </p>
            <p className="font-[var(--font-sans)] text-[13px] text-[var(--color-text-muted)] mt-1">
              Polygenic score in the <strong>{conditionDetail.condition.prsPercentile}th percentile</strong> for population background.
            </p>
          </div>
          <div className="bg-[var(--color-background)] p-3.5 rounded-2xl border border-[var(--color-border)] border-l-4 border-l-[var(--color-status-teal)]">
            <p className="font-[var(--font-sans)] text-[13px] text-[var(--color-text-muted)] leading-relaxed flex items-start gap-2">
              <span className="material-symbols-outlined text-[var(--color-status-teal)] text-[20px] shrink-0 mt-0.5">merge</span>
              <span>
                <strong className="text-[var(--color-text)] font-semibold">Synergistic Impact Note:</strong> {calculated.synergisticNote}
              </span>
            </p>
          </div>
        </div>

        {/* Risk Progress Bar */}
        <div className="mt-6 pt-4 border-t border-[var(--color-border)]">
          <div className="flex justify-between font-[var(--font-sans)] text-[12px] font-medium text-[var(--color-text-muted)] mb-1.5">
            <span>Low Risk (0–35%)</span>
            <span>Moderate Risk (35–65%)</span>
            <span>High Risk (65–100%)</span>
          </div>
          <div className="w-full h-3 bg-[var(--color-border)] rounded-full overflow-hidden flex relative">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                calculated.riskLevel === 'HIGH'
                  ? 'bg-[var(--color-status-red)]'
                  : calculated.riskLevel === 'ELEVATED'
                  ? 'bg-[var(--color-status-amber)]'
                  : 'bg-[var(--color-status-teal)]'
              }`}
              style={{ width: `${calculated.scorePercent}%` }}
            />
            {/* Markers */}
            <div className="absolute left-[35%] top-0 bottom-0 w-[1px] bg-white opacity-60"></div>
            <div className="absolute left-[65%] top-0 bottom-0 w-[1px] bg-white opacity-60"></div>
          </div>
          <div className="flex justify-between items-center mt-2 text-[12px] text-[var(--color-text-muted)]">
            <span>Calculated patient percentile composite: <strong className="tabular-nums text-[var(--color-text)]">{calculated.scorePercent}%</strong></span>
            <span className="font-semibold text-[var(--color-text)]">Actionable Threshold Exceeded</span>
          </div>
        </div>
      </section>

      {/* Two Column Grid: Hereditary Factors & Current Health Markers */}
      <div id="genetic-section" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Hereditary Factors */}
        <div className="lg:col-span-6 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 shadow-[0_4px_16px_rgba(63,59,55,0.06)] flex flex-col">
          <div className="flex items-center gap-2.5 mb-4 border-b border-[var(--color-border)] pb-3">
            <div className="p-1.5 rounded-xl bg-[var(--color-text)] text-white">
              <span className="material-symbols-outlined text-[18px]">genetics</span>
            </div>
            <h3 className="font-[var(--font-sans)] text-[18px] font-bold text-[var(--color-text)]">Hereditary Factors (Polygenic)</h3>
          </div>

          <div className="flex-1 flex flex-col gap-3">
            {conditionDetail.hereditaryFactors.map((factor, idx) => (
              <div key={idx} className="p-3.5 bg-[var(--color-background)] rounded-2xl border border-[var(--color-border)] flex flex-col gap-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-[var(--font-sans)] text-[14px] font-bold text-[var(--color-text)]">{factor.title}</h4>
                    {factor.subtitle && (
                      <p className="text-[12px] text-[var(--color-text-muted)]">{factor.subtitle}</p>
                    )}
                  </div>
                  {factor.riskIncrease && (
                    <span className="px-2 py-0.5 bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-status-red)] rounded-full text-[11px] font-bold">
                      {factor.riskIncrease}
                    </span>
                  )}
                </div>
                {factor.meterPercent && (
                  <div className="w-full bg-[var(--color-border)] h-1.5 rounded-full overflow-hidden mt-1">
                    <div className="bg-[var(--color-status-red)] h-full rounded-full" style={{ width: `${factor.meterPercent}%` }}></div>
                  </div>
                )}
                {factor.details && (
                  <p className="text-[12px] text-[var(--color-text-muted)] mt-0.5">{factor.details}</p>
                )}
              </div>
            ))}

            <div className="p-3 bg-[var(--color-background)] rounded-2xl border border-[var(--color-status-teal)] text-[12px] text-[var(--color-text)]">
              <strong>Clinical Insight:</strong> First-degree early onset history indicates an autosomal non-classical inheritance pattern requiring intensive biomarker monitoring.
            </div>
          </div>
        </div>

        {/* Right Column: Current Health Markers */}
        <div id="modifiable-section" className="scroll-mt-24 lg:col-span-6 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 shadow-[0_4px_16px_rgba(63,59,55,0.06)] flex flex-col">
          <div className="flex items-center gap-2.5 mb-4 border-b border-[var(--color-border)] pb-3">
            <div className="p-1.5 rounded-xl bg-[var(--color-background)] text-[var(--color-status-teal)] border border-[var(--color-status-teal)]">
              <span className="material-symbols-outlined text-[18px]">monitor_heart</span>
            </div>
            <h3 className="font-[var(--font-sans)] text-[18px] font-bold text-[var(--color-text)]">Current Health Biomarkers</h3>
          </div>

          <div className="flex-1 flex flex-col gap-2.5">
            {calculated.healthMarkers.map((marker, idx) => (
              <div
                key={idx}
                className={`flex justify-between items-center p-3 rounded-2xl border transition-colors ${
                  marker.status === 'critical'
                    ? 'bg-[var(--color-surface)] border-[var(--color-status-red)]'
                    : marker.status === 'elevated'
                    ? 'bg-[var(--color-surface)] border-[var(--color-status-amber)]'
                    : 'bg-[var(--color-background)] border-[var(--color-border)]'
                }`}
              >
                <span className="font-[var(--font-sans)] text-[13px] font-semibold text-[var(--color-text-muted)]">
                  {marker.label}
                </span>
                <div className="flex items-center gap-2">
                  <span className={`font-[var(--font-sans)] text-[14px] font-bold tabular-nums ${
                    marker.status === 'critical'
                      ? 'text-[var(--color-status-red)]'
                      : marker.status === 'elevated'
                      ? 'text-[var(--color-status-amber)]'
                      : 'text-[var(--color-text)]'
                  }`}>
                    {marker.value}
                  </span>
                  {marker.statusText && (
                    <span className={`text-[12px] font-normal ${
                      marker.status === 'critical' ? 'text-[var(--color-status-red)]' : 'text-[var(--color-text-muted)]'
                    }`}>
                      {marker.statusText}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Prevention Matrix (3-Pillar Bento Grid) */}
      <section id="prevention-section" className="scroll-mt-24 mt-2">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-4 border-b border-[var(--color-border)] pb-3">
          <div>
            <h3 className="font-[var(--font-sans)] text-[20px] font-bold text-[var(--color-text)]">
              Integrated Prevention Matrix
            </h3>
            <p className="text-[13px] text-[var(--color-text-muted)]">
              Targeted multi-domain interventions tailored to both genomic score and modifiable phenotype.
            </p>
          </div>
          <span className="text-[12px] text-[var(--color-text)] bg-[var(--color-surface)] border border-[var(--color-status-teal)] px-3 py-1 rounded-full font-semibold self-start">
            Interactive Protocol Checklist
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {conditionDetail.preventionPillars.map((pillar, idx) => {
            const topColor =
              pillar.pillar === 'LIFESTYLE'
                ? 'bg-[var(--color-status-teal)]'
                : pillar.pillar === 'SCREENING'
                ? 'bg-[var(--color-text)]'
                : 'bg-[var(--color-status-red)]';

            return (
              <div
                key={idx}
                className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 shadow-[0_4px_16px_rgba(63,59,55,0.06)] hover:-translate-y-0.5 transition-all relative overflow-hidden flex flex-col"
              >
                <div className={`absolute top-0 left-0 w-full h-1.5 ${topColor}`} />
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-[20px] text-[var(--color-text)]">
                    {pillar.icon}
                  </span>
                  <h4 className="font-[var(--font-sans)] text-[13px] font-bold text-[var(--color-text)] uppercase tracking-wider">
                    {pillar.title}
                  </h4>
                </div>

                <ul className="space-y-3 font-[var(--font-sans)] text-[13px] text-[var(--color-text)] flex-1">
                  {pillar.items.map((item) => {
                    const isDone = !!completedItems[item.id];
                    return (
                      <li
                        key={item.id}
                        onClick={() => toggleItem(item.id)}
                        className={`flex items-start gap-2.5 p-2 rounded-lg cursor-pointer transition-colors border ${
                          isDone
                            ? 'bg-[var(--color-background)] border-[var(--color-status-teal)] text-[var(--color-text)]'
                            : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:bg-[var(--color-background)]'
                        }`}
                      >
                        <button
                          type="button"
                          className={`mt-0.5 w-4 h-4 rounded-sm flex items-center justify-center shrink-0 border transition-colors ${
                            isDone ? 'bg-[var(--color-status-teal)] border-[var(--color-status-teal)] text-white' : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                          }`}
                        >
                          {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                        </button>
                        <span className={`leading-relaxed ${isDone ? 'line-through opacity-80' : ''}`}>
                          {item.text}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Gaps & Next Steps Banner */}
      <section
        id="next-steps-section"
        className="scroll-mt-24 mt-2 bg-[var(--color-surface)] text-[var(--color-text)] rounded-2xl p-5 sm:p-6 shadow-[0_4px_16px_rgba(63,59,55,0.06)] border border-[var(--color-border)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--color-background)] flex items-center justify-center text-[var(--color-accent)] shrink-0 border border-[var(--color-border)]">
            <span className="material-symbols-outlined text-[26px]">rule</span>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold tracking-widest uppercase text-[var(--color-text)] bg-[var(--color-surface)] border border-[var(--color-status-amber)] px-2 py-0.5 rounded-full">
                Required Diagnostic
              </span>
              <h4 className="font-[var(--font-sans)] text-[18px] font-bold text-[var(--color-text)]">
                Critical Gaps &amp; Immediate Next Steps
              </h4>
            </div>
            <p className="font-[var(--font-sans)] text-[14px] text-[var(--color-text-muted)] leading-relaxed max-w-2xl">
              Current assay lacks specific deep phenotype markers. <strong>Lipoprotein(a) [Lp(a)] and Fasting Insulin testing are strictly required</strong> to finalize cardiovascular and metabolic stratification.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap gap-3 w-full md:w-auto shrink-0">
          <button
            onClick={() => onOrderTests('Lipoprotein(a) [Lp(a)] & Lipid Subfraction Assay')}
            className="w-full sm:w-auto px-5 py-2.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] hover:-translate-y-0.5 text-white font-[var(--font-sans)] text-[13px] font-bold rounded-xl shadow-[0_4px_16px_rgba(63,59,55,0.06)] transition-all flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">science</span>
            Order Tests
            <ArrowRight className="w-4 h-4 ml-1" />
          </button>
          <button
            onClick={onReferral}
            className="w-full sm:w-auto px-4 py-2.5 bg-[var(--color-surface)] hover:bg-[var(--color-background)] text-[var(--color-text)] font-[var(--font-sans)] text-[13px] font-medium rounded-xl border border-[var(--color-border)] transition-all flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">contact_mail</span>
            Refer to Genetic Counselor
          </button>
        </div>
      </section>
    </div>
  );
};
