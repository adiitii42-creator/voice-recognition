import React from 'react';
import {
  AlertTriangle,
  AudioWaveform,
  CheckCircle2,
  Download,
  Info,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { AnalysisResult, NavSection, RiskCategory } from '../types';
import { downloadAnalysisPdf } from '../utils/pdfReport';
import { WaveformVisualizer } from './WaveformVisualizer';

interface RiskAssessmentViewProps {
  result: AnalysisResult | null;
  onNavigate: (section: NavSection) => void;
}

export const RiskAssessmentView: React.FC<RiskAssessmentViewProps> = ({
  result,
  onNavigate,
}) => {
  if (!result) {
    return (
      <div className="glass-surface rounded-xl p-10 text-center max-w-2xl mx-auto space-y-4">
        <div className="mx-auto w-12 h-12 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
          <AudioWaveform className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-semibold text-slate-100">
          No Active Risk Report Selected
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Upload an audio recording, record from your microphone, or load one of our sample scam
          scenarios in the Voice Analyzer to generate a detailed Risk Assessment Report.
        </p>
        <button
          type="button"
          onClick={() => onNavigate(NavSection.Analyzer)}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
        >
          Go to Voice Analyzer
        </button>
      </div>
    );
  }

  const isHigh = result.riskCategory === RiskCategory.High;
  const isMedium = result.riskCategory === RiskCategory.Medium;

  const hasSecurityAlertTrigger =
    result.contextFlags.urgentMoneyRequest ||
    result.contextFlags.asksForOtpOrCredentials ||
    result.contextFlags.createsPanicOrSecrecy ||
    result.contextFlags.unverifiedCallerIdentity ||
    isHigh;

  const riskAccent = isHigh ? 'crimson' : isMedium ? 'amber' : 'emerald';
  const riskColorText = isHigh
    ? 'text-red-400'
    : isMedium
    ? 'text-amber-400'
    : 'text-emerald-400';
  const riskBorder = isHigh
    ? 'border-red-500/40 bg-red-950/25'
    : isMedium
    ? 'border-amber-500/40 bg-amber-950/20'
    : 'border-emerald-500/35 bg-emerald-950/20';

  const acousticIndicators = [
    {
      label: 'Dynamic Range',
      value: `${result.acousticMetrics.dynamicRangeDb.toFixed(1)} dB`,
      percent: Math.min(100, Math.round((result.acousticMetrics.dynamicRangeDb / 40) * 100)),
      note: 'Wider range reflects natural vocal emphasis',
    },
    {
      label: 'Pause Regularity',
      value: `${Math.round(result.acousticMetrics.pauseRegularity * 100)}%`,
      percent: Math.round(result.acousticMetrics.pauseRegularity * 100),
      note: 'High regularity can indicate stitched phrasing',
    },
    {
      label: 'Silence / Breath Ratio',
      value: `${Math.round(result.acousticMetrics.silenceRatio * 100)}%`,
      percent: Math.min(100, Math.round(result.acousticMetrics.silenceRatio * 200)),
      note: 'Natural conversation includes irregular pauses',
    },
    {
      label: 'Spectral Flatness',
      value: `${Math.round(result.acousticMetrics.spectralFlatness * 100)}%`,
      percent: Math.round(result.acousticMetrics.spectralFlatness * 100),
      note: 'Higher values can signal codec noise or flattening',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Security Alert System Banner */}
      {hasSecurityAlertTrigger && (
        <section
          role="alert"
          aria-label="Security Alert System"
          className="rounded-xl border border-red-500/45 bg-red-950/35 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-base font-semibold text-red-200">
                  Security Alert: Unverified High-Risk Request Indicators Active
                </h2>
                <p className="text-xs sm:text-sm text-red-200/85 mt-0.5">
                  Pause immediately before transferring funds, sharing one-time passcodes, or acting under urgency.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.FamilySafeWord)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Run Family SafeWord Check</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-red-100/90 border-t border-red-500/25 pt-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-300 shrink-0" />
              <span>Do not send money or gift cards yet</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-300 shrink-0" />
              <span>Never read SMS OTP codes aloud</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-300 shrink-0" />
              <span>Hang up &amp; dial saved phone number</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-300 shrink-0" />
              <span>Confirm via a second family channel</span>
            </div>
          </div>
        </section>
      )}

      {/* Report Header & Actions */}
      <section className={`rounded-xl border p-6 space-y-5 ${riskBorder}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{result.fileName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {result.acousticMetrics.durationSec.toFixed(2)}s
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {result.analysisMode === 'ai' ? 'Live Gemini AI Analysis' : 'Demo Analysis Mode'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{new Date(result.analyzedAt).toLocaleString()}</span>
            </div>

            <div className="flex items-center gap-3">
              {isHigh ? (
                <AlertTriangle className={`w-7 h-7 ${riskColorText} shrink-0`} />
              ) : isMedium ? (
                <ShieldAlert className={`w-7 h-7 ${riskColorText} shrink-0`} />
              ) : (
                <ShieldCheck className={`w-7 h-7 ${riskColorText} shrink-0`} />
              )}
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-50">
                <span className={riskColorText}>{result.riskCategory} Risk</span> Assessment
              </h2>
            </div>

            <p className="font-mono text-xs sm:text-sm tabular-nums text-slate-300">
              {result.confidenceLabel} · Engine: {result.modelUsed}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => downloadAnalysisPdf(result)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF Report</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.Analyzer)}
              className="px-4 py-2.5 rounded-lg text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap"
            >
              Analyze Another
            </button>
          </div>
        </div>

        {/* Probabilistic gauge bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-400">
            <span>Low Synthetic / Fraud Risk</span>
            <span className="font-mono tabular-nums text-slate-200">
              Indicative Risk Index: {result.indicativeScore} / 100 (±{result.uncertaintyMargin}%)
            </span>
            <span>High Risk</span>
          </div>
          <div className="relative h-2.5 w-full rounded-full bg-slate-900/90 border border-slate-800 overflow-hidden">
            <div
              style={{ width: `${result.indicativeScore}%` }}
              className={`h-full transition-all duration-500 ${
                isHigh
                  ? 'bg-gradient-to-r from-amber-500 to-red-500'
                  : isMedium
                  ? 'bg-gradient-to-r from-blue-500 to-amber-500'
                  : 'bg-gradient-to-r from-emerald-500 to-blue-500'
              }`}
            />
          </div>
        </div>
      </section>

      {/* Waveform & Acoustic Telemetry */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-surface rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-100">
              Audio Waveform &amp; Plain-English Explanation
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {result.acousticMetrics.sampleRate} Hz
            </span>
          </div>

          <WaveformVisualizer peaks={result.waveformPeaks} progress={1} accent={riskAccent} height={96} />

          <p className="text-sm text-slate-200 leading-relaxed pt-1">
            {result.simpleExplanation}
          </p>

          {result.transcript && (
            <div className="pt-3 border-t border-slate-800/80 space-y-1.5">
              <p className="text-xs font-medium text-slate-400">Transcript / Speech Content Summary</p>
              <p className="text-sm text-slate-300 leading-relaxed">{result.transcript}</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 glass-surface rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Measured Acoustic Telemetry
          </h3>
          <div className="space-y-4">
            {acousticIndicators.map((metric) => (
              <div key={metric.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-slate-200">{metric.label}</span>
                  <span className="font-mono tabular-nums text-blue-300">{metric.value}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${metric.percent}%` }}
                    className="h-full bg-gradient-to-r from-blue-500 to-violet-500"
                  />
                </div>
                <p className="text-[11px] text-slate-500">{metric.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Characteristics & Warning Signs */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-surface rounded-xl p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Detected Audio Characteristics
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
            {result.detectedCharacteristics.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="font-mono text-xs text-blue-400 mt-1">0{idx + 1}.</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-surface rounded-xl p-6 space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Potential Warning Signs
          </h3>
          <ul className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
            {result.warningSigns.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Limitations & Next Steps */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 glass-surface rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-blue-300">
            <Info className="w-5 h-5 shrink-0" />
            <h3 className="font-display text-base font-semibold text-slate-100">
              Important Accuracy Limitations
            </h3>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">{result.limitationsNote}</p>
        </div>

        <div className="lg:col-span-6 glass-surface rounded-xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Recommended Verification Actions
          </h3>
          <ol className="space-y-2 text-sm text-slate-300 leading-relaxed list-decimal list-inside">
            {result.recommendedActions.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate(NavSection.FamilySafeWord)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white transition-colors"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Proceed to Family SafeWord Verification</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
