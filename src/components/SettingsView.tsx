import React, { useState } from 'react';
import { Accessibility, Database, RefreshCw, Shield } from 'lucide-react';
import { AppSettings, BackendStatus } from '../types';
import { getApiBaseUrl } from '../utils/api';

interface SettingsViewProps {
  aiConfigured: boolean;
  backendStatus: BackendStatus;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onResetAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  aiConfigured,
  backendStatus,
  settings,
  onUpdateSettings,
  onResetAllData,
}) => {
  const [resetDone, setResetDone] = useState(false);
  const apiEndpoint = getApiBaseUrl() || (typeof window !== 'undefined' ? window.location.origin : '');

  const toggle = (key: keyof AppSettings) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Analysis Engine Mode */}
      <section className="glass-surface rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-blue-400">
          <Shield className="w-5 h-5" />
          <h2 className="font-display text-base font-semibold text-slate-100">
            Voice Analysis Engine Mode
          </h2>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">
          {aiConfigured
            ? 'A server-side Gemini API key is configured. VoiceShield AI runs multimodal audio analysis unless you choose Demo Analysis Mode below.'
            : 'No server-side Gemini API key is currently configured, so VoiceShield AI runs in clearly labeled Demo Analysis Mode using real Web Audio signal statistics.'}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-lg bg-[#050814]/75 border border-slate-800 text-xs">
          <span className="text-slate-400">
            Backend API:{' '}
            <code className="font-mono text-slate-200">{apiEndpoint}</code>
          </span>
          <span
            className={
              backendStatus === 'connected'
                ? 'font-medium text-emerald-400'
                : backendStatus === 'checking'
                ? 'font-medium text-amber-400'
                : 'font-medium text-red-400'
            }
          >
            {backendStatus === 'connected'
              ? 'Connected'
              : backendStatus === 'checking'
              ? 'Connecting...'
              : 'Unreachable (Render may be waking up)'}
          </span>
        </div>

        <label className="flex items-center justify-between gap-4 p-4 rounded-lg bg-[#050814]/75 border border-slate-800 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-slate-100">Force Demo Analysis Mode</p>
            <p className="text-xs text-slate-400 mt-0.5">
              Inspect Web Audio telemetry and heuristic indicators locally without sending audio to
              the AI model.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.preferDemoMode}
            onChange={() => toggle('preferDemoMode')}
            className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
          />
        </label>
      </section>

      {/* Accessibility Preferences */}
      <section className="glass-surface rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-violet-400">
          <Accessibility className="w-5 h-5" />
          <h2 className="font-display text-base font-semibold text-slate-100">
            Accessibility &amp; Readability
          </h2>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between gap-4 p-4 rounded-lg bg-[#050814]/75 border border-slate-800 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-100">High-Contrast Surfaces</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Increases border definition and darkens card backgrounds for stronger text legibility.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.highContrast}
              onChange={() => toggle('highContrast')}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-4 rounded-lg bg-[#050814]/75 border border-slate-800 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-100">Larger Base Typography</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Scales interface text size for comfortable reading by older family members.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.largeText}
              onChange={() => toggle('largeText')}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-4 rounded-lg bg-[#050814]/75 border border-slate-800 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-100">Reduced Motion</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Disables waveform scale transitions and UI animations.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={() => toggle('reducedMotion')}
              className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500"
            />
          </label>
        </div>
      </section>

      {/* Local Storage & Demo Reset */}
      <section className="glass-surface rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-emerald-400">
          <Database className="w-5 h-5" />
          <h2 className="font-display text-base font-semibold text-slate-100">
            Local Preferences &amp; Privacy
          </h2>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">
          Non-sensitive demo preferences—including your sample Family Trust Network, awareness
          progress, and recent analysis summaries—are stored strictly in this browser’s local
          storage. Do not enter real banking passwords or government IDs.
        </p>
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              onResetAllData();
              setResetDone(true);
              window.setTimeout(() => setResetDone(false), 3000);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset All Local Demo Data</span>
          </button>
          {resetDone && (
            <span className="text-xs text-emerald-400">Demo data restored to defaults.</span>
          )}
        </div>
      </section>
    </div>
  );
};
