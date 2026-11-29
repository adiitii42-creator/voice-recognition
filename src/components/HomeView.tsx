import React, { useState } from 'react';
import {
  ArrowRight,
  AudioWaveform,
  BookOpen,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { AnalysisResult, FamilyContact, NavSection, RiskCategory } from '../types';

interface HomeViewProps {
  history: AnalysisResult[];
  contacts: FamilyContact[];
  safeWordSet: boolean;
  awarenessScore: number;
  onNavigate: (section: NavSection) => void;
  onOpenReport: (result: AnalysisResult) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  history,
  contacts,
  safeWordSet,
  awarenessScore,
  onNavigate,
  onOpenReport,
}) => {
  const [imgError, setImgError] = useState(false);

  const highRiskCount = history.filter((item) => item.riskCategory === RiskCategory.High).length;
  const verifiedContactsCount = contacts.filter((c) => c.verificationStatus === 'Verified').length;

  return (
    <div className="space-y-8">
      {/* Hero Split */}
      <section className="glass-surface rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-blue-300 tracking-wide">
              Voice Fraud Defense &amp; Family Identity Verification
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-50 leading-tight text-balance">
              Trust the Voice, But Verify the Identity.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              VoiceShield AI helps you inspect suspicious voice messages for synthetic audio indicators,
              spot urgency and manipulation patterns, and verify loved ones independently before sending
              money or sharing sensitive codes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate(NavSection.Analyzer)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <AudioWaveform className="w-4 h-4" />
              <span>Analyze Suspicious Recording</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.FamilySafeWord)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-slate-800/80 hover:bg-slate-700/80 text-slate-100 border border-slate-700/80 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <KeyRound className="w-4 h-4 text-violet-400" />
              <span>Family SafeWord Protocol</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#060B18] border-t lg:border-t-0 lg:border-l border-slate-800/80">
          {!imgError ? (
            <img
              src="/src/assets/images/voice_shield_acoustic_wave_1795952722301.jpg"
              alt="VoiceShield AI acoustic shield and soundwave interference visualization"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-950/60 via-[#070D20] to-violet-950/50 text-center">
              <ShieldCheck className="w-12 h-12 text-blue-400 mb-3" />
              <p className="text-sm font-medium text-slate-200">Acoustic Signal Inspection</p>
              <p className="text-xs text-slate-400 mt-1">Probabilistic voice indicator analysis</p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050814]/80 via-transparent to-transparent" />
        </div>
      </section>

      {/* 4-column metric strip */}
      <section aria-label="Security metrics overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-surface rounded-xl p-5 space-y-1.5">
          <p className="text-xs text-slate-400">Recordings Analyzed</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-100">
            {history.length}
          </p>
          <p className="text-xs text-slate-500">
            {highRiskCount} high-risk alert{highRiskCount === 1 ? '' : 's'} logged
          </p>
        </div>

        <div className="glass-surface rounded-xl p-5 space-y-1.5">
          <p className="text-xs text-slate-400">Family Trust Network</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-100">
            {verifiedContactsCount} / {contacts.length}
          </p>
          <p className="text-xs text-slate-500">Trusted contacts with saved callbacks</p>
        </div>

        <div className="glass-surface rounded-xl p-5 space-y-1.5">
          <p className="text-xs text-slate-400">Private SafeWord Status</p>
          <p className="font-display text-xl font-semibold text-slate-100">
            {safeWordSet ? 'Configured' : 'Not Set Yet'}
          </p>
          <p className="text-xs text-slate-500">Pair with separate-channel callback</p>
        </div>

        <div className="glass-surface rounded-xl p-5 space-y-1.5">
          <p className="text-xs text-slate-400">Awareness Score</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-blue-300">
            {awarenessScore}%
          </p>
          <p className="text-xs text-slate-500">Scenarios, quiz &amp; family readiness</p>
        </div>
      </section>

      {/* Core Workflows & Guardrails */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-surface rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-blue-400">
              <AudioWaveform className="w-5 h-5" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                Voice &amp; Acoustic Inspection
              </h3>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Upload MP3, WAV, or M4A recordings—or test built-in scam samples—to inspect dynamic range,
              pause cadence, and social-engineering urgency triggers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(NavSection.Analyzer)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors w-fit"
          >
            <span>Open Voice Analyzer</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="glass-surface rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-violet-400">
              <KeyRound className="w-5 h-5" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                Family SafeWord Verification
              </h3>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Create a private verification phrase and use the guided emergency checklist whenever a
              caller claims an urgent accident, arrest, or wire transfer.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(NavSection.FamilySafeWord)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-300 hover:text-violet-200 transition-colors w-fit"
          >
            <span>Verify an Urgent Request</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="glass-surface rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-400">
              <BookOpen className="w-5 h-5" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                Scam Awareness Training
              </h3>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Practice responding to realistic fictional fraud calls, learn how to protect elderly
              parents, and boost your Family Awareness Score.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(NavSection.Awareness)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-400 hover:text-emerald-300 transition-colors w-fit"
          >
            <span>Launch Training Center</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Recent Activity & Safety Principle */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-surface rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-base font-semibold text-slate-100">
              Recent Voice Assessments
            </h3>
            <button
              type="button"
              onClick={() => onNavigate(NavSection.History)}
              className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
            >
              View All History
            </button>
          </div>

          {history.length === 0 ? (
            <div className="py-8 text-center space-y-3 border-t border-slate-800/80">
              <p className="text-sm text-slate-400">
                No recordings have been analyzed in this browser yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate(NavSection.Analyzer)}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors"
              >
                Run First Sample or Upload
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {history.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenReport(item)}
                      className="text-sm font-medium text-slate-100 hover:text-blue-300 truncate block text-left"
                    >
                      {item.fileName}
                    </button>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span className="font-mono tabular-nums">
                        {item.acousticMetrics.durationSec.toFixed(1)}s
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.analysisMode === 'ai' ? 'Live Gemini AI' : 'Demo Mode'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(item.analyzedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`text-xs font-medium ${
                        item.riskCategory === RiskCategory.High
                          ? 'text-red-400'
                          : item.riskCategory === RiskCategory.Medium
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {item.riskCategory} Risk
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenReport(item)}
                      className="text-xs font-medium text-slate-300 hover:text-white px-2.5 py-1 rounded-md bg-slate-800/80 hover:bg-slate-700/80 transition-colors"
                    >
                      Open
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 glass-surface rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-amber-400">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <h3 className="font-display text-base font-semibold text-slate-100">
              Core AI Accuracy &amp; Safety Principle
            </h3>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Automated voice analysis is strictly probabilistic, never definitive proof. Phone network
            compression, illness, or noisy microphones can trigger false positives, while advanced clones
            can sound natural and cause false negatives.
          </p>
          <ul className="space-y-2 text-xs text-slate-400 leading-relaxed border-t border-slate-800/80 pt-3">
            <li>• Never wire money, buy gift cards, or share OTPs based solely on a familiar voice.</li>
            <li>• Never treat a Low Risk audio score as permission to skip identity verification.</li>
            <li>• Always hang up and call back using a previously saved contact number.</li>
          </ul>
        </div>
      </section>
    </div>
  );
};
