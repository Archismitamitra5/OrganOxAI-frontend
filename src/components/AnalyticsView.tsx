import React, { useState } from 'react';
import { PatientData } from '../types';
import { CONDITIONS_DATA } from '../data/clinicalData';
import { computeRiskForCondition } from '../utils/riskCalculator';
import { BarChart3, TrendingUp, Users, Activity, Dna, ArrowUpRight, ArrowDownRight, Layers } from 'lucide-react';

interface AnalyticsViewProps {
  patient: PatientData;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ patient }) => {
  const [activeMetric, setActiveMetric] = useState<'cad' | 't2d' | 'alzheimers'>('cad');

  const cadRisk = computeRiskForCondition(patient, 'cad');
  const t2dRisk = computeRiskForCondition(patient, 't2d');
  const alzRisk = computeRiskForCondition(patient, 'alzheimers');

  // Distribution chart mock data for cohort bell curve
  const cohortDistribution = [
    { percentile: '0-10%', count: 120, isCurrentPatient: false },
    { percentile: '10-25%', count: 280, isCurrentPatient: false },
    { percentile: '25-50%', count: 620, isCurrentPatient: false },
    { percentile: '50-75%', count: 580, isCurrentPatient: false },
    { percentile: '75-90%', count: 310, isCurrentPatient: cadRisk.scorePercent >= 75 && cadRisk.scorePercent < 90 },
    { percentile: '90-99%', count: 140, isCurrentPatient: cadRisk.scorePercent >= 90 },
  ];

  return (
    <div className="max-w-[1280px] mx-auto w-full flex flex-col gap-8 pb-16 font-[var(--font-sans)]">
      {/* Title */}
      <div>
        <h1 className="font-[var(--font-sans)] text-[24px] md:text-[32px] font-bold text-[var(--color-text)] tracking-tight">
          Population Cohort &amp; Genomic Analytics
        </h1>
        <p className="text-[15px] text-[var(--color-text-muted)] mt-1">
          Comparative polygenic risk distribution across reference cohorts (N=240,000 biobank individuals).
        </p>
      </div>

      {/* Top Stat Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* CAD Card */}
        <div
          onClick={() => setActiveMetric('cad')}
            className={`p-5 rounded-2xl border shadow-[0_4px_16px_rgba(63,59,55,0.06)] cursor-pointer transition-all hover:-translate-y-0.5 ${
            activeMetric === 'cad'
              ? 'bg-[var(--color-surface)] border-[var(--color-status-teal)] ring-1 ring-[var(--color-status-teal)]'
              : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-accent)]'
          }`}
        >
          <div className="flex justify-between items-start mb-2">
            <span className="text-[12px] font-bold text-[var(--color-text-muted)] uppercase">Coronary Artery Disease</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--color-surface)] text-[var(--color-text)] border ${cadRisk.riskLevel === 'HIGH' ? 'border-[var(--color-status-red)]' : cadRisk.riskLevel === 'ELEVATED' ? 'border-[var(--color-status-amber)]' : 'border-[var(--color-status-teal)]'}`}>
              {cadRisk.riskLevel}
            </span>
          </div>
          <div className="text-[28px] font-bold text-[var(--color-text)] font-[var(--font-sans)] tabular-nums">
            {cadRisk.scorePercent}th <span className="text-[14px] font-normal text-[var(--color-text-muted)]">Percentile</span>
          </div>
          <p className="text-[12px] text-[var(--color-text-muted)] mt-2 flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-[var(--color-status-red)]">trending_up</span>
            <span>+2.4x lifetime relative hazard vs mean</span>
          </p>
        </div>

        {/* T2D Card */}
        <div
          onClick={() => setActiveMetric('t2d')}
            className={`p-5 rounded-2xl border shadow-[0_4px_16px_rgba(63,59,55,0.06)] cursor-pointer transition-all hover:-translate-y-0.5 ${
            activeMetric === 't2d'
              ? 'bg-[var(--color-surface)] border-[var(--color-status-teal)] ring-1 ring-[var(--color-status-teal)]'
              : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-accent)]'
          }`}
        >
          <div className="flex justify-between items-start mb-2">
            <span className="text-[12px] font-bold text-[var(--color-text-muted)] uppercase">Type 2 Diabetes</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--color-surface)] text-[var(--color-text)] border ${t2dRisk.riskLevel === 'HIGH' ? 'border-[var(--color-status-red)]' : t2dRisk.riskLevel === 'ELEVATED' ? 'border-[var(--color-status-amber)]' : 'border-[var(--color-status-teal)]'}`}>
              {t2dRisk.riskLevel}
            </span>
          </div>
          <div className="text-[28px] font-bold text-[var(--color-text)] font-[var(--font-sans)] tabular-nums">
            {t2dRisk.scorePercent}th <span className="text-[14px] font-normal text-[var(--color-text-muted)]">Percentile</span>
          </div>
          <p className="text-[12px] text-[var(--color-text-muted)] mt-2 flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-[var(--color-status-teal)]">trending_down</span>
            <span>-35% potential reduction with lifestyle</span>
          </p>
        </div>

        {/* Alzheimers Card */}
        <div
          onClick={() => setActiveMetric('alzheimers')}
            className={`p-5 rounded-2xl border shadow-[0_4px_16px_rgba(63,59,55,0.06)] cursor-pointer transition-all hover:-translate-y-0.5 ${
            activeMetric === 'alzheimers'
              ? 'bg-[var(--color-surface)] border-[var(--color-status-teal)] ring-1 ring-[var(--color-status-teal)]'
              : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-accent)]'
          }`}
        >
          <div className="flex justify-between items-start mb-2">
            <span className="text-[12px] font-bold text-[var(--color-text-muted)] uppercase">Alzheimer's / ApoE</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--color-surface)] text-[var(--color-text)] border ${alzRisk.riskLevel === 'HIGH' ? 'border-[var(--color-status-red)]' : alzRisk.riskLevel === 'ELEVATED' ? 'border-[var(--color-status-amber)]' : 'border-[var(--color-status-teal)]'}`}>
              {alzRisk.riskLevel}
            </span>
          </div>
          <div className="text-[28px] font-bold text-[var(--color-text)] font-[var(--font-sans)] tabular-nums">
            {alzRisk.scorePercent}th <span className="text-[14px] font-normal text-[var(--color-text-muted)]">Percentile</span>
          </div>
          <p className="text-[12px] text-[var(--color-text-muted)] mt-2 flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-[var(--color-accent)]">info</span>
            <span>Microvascular modulation indicated</span>
          </p>
        </div>
      </div>

      {/* Polygenic Risk Distribution Bell Curve Graphic */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 shadow-[0_4px_16px_rgba(63,59,55,0.06)] flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-[var(--color-border)] pb-4">
          <div>
            <h2 className="font-[var(--font-sans)] text-[18px] font-bold text-[var(--color-text)]">
              Population Polygenic Risk Distribution: {activeMetric.toUpperCase()}
            </h2>
            <p className="text-[12px] text-[var(--color-text-muted)]">
              Patient placement within the global age &amp; ancestry-matched genomic database.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[var(--color-status-red)]"></span>
            <span className="text-[12px] text-[var(--color-text-muted)] tabular-nums">Patient #882-XJ Position ({cadRisk.scorePercent}th %)</span>
          </div>
        </div>

        {/* CSS Bell Curve Chart Bars */}
        <div className="pt-6 pb-2">
          <div className="flex items-end justify-between gap-3 h-48 px-4 border-b border-[var(--color-border)]">
            {cohortDistribution.map((col, idx) => {
              const maxVal = 620;
              const heightPct = (col.count / maxVal) * 100;
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group relative">
                  {col.isCurrentPatient && (
                    <div className="absolute -top-8 bg-[var(--color-status-red)] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-[0_4px_16px_rgba(63,59,55,0.06)] whitespace-nowrap">
                      Current Patient
                    </div>
                  )}
                  <div
                    className={`w-full rounded-t-md transition-all duration-300 ${
                      col.isCurrentPatient
                        ? 'bg-[var(--color-status-red)] ring-2 ring-[var(--color-status-red)]/30'
                        : 'bg-[var(--color-border)] group-hover:bg-[var(--color-accent)]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  ></div>
                  <span className="text-[11px] text-[var(--color-text-muted)] font-medium rotate-0 text-center">
                    {col.percentile}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[11px] text-[var(--color-text-muted)] px-4 pt-2">
            <span>Low Risk Range</span>
            <span>Population Median (50th %)</span>
            <span>High Vulnerability Range</span>
          </div>
        </div>

        <div className="bg-[var(--color-background)] p-4 rounded-2xl border border-[var(--color-border)] text-[13px] text-[var(--color-text-muted)]">
          <strong className="text-[var(--color-text)]">Scientific Methodology:</strong> Polygenic risk scores are calculated using a validated 6.6-million SNP Bayesian regression model (LDPred2) normalized across multi-ancestry cohorts.
        </div>
      </div>
    </div>
  );
};
