import React from 'react';
import { AudioWaveform, Menu } from 'lucide-react';
import { NavSection } from '../types';

interface TopBarProps {
  activeSection: NavSection;
  aiConfigured: boolean;
  preferDemoMode: boolean;
  onOpenMobileMenu: () => void;
  onGoToAnalyzer: () => void;
}

const SECTION_LABELS: Record<NavSection, string> = {
  [NavSection.Home]: 'Security Overview',
  [NavSection.Analyzer]: 'Voice Analyzer',
  [NavSection.Assessment]: 'Risk Assessment',
  [NavSection.FamilySafeWord]: 'Family SafeWord Protocol',
  [NavSection.Awareness]: 'Scam Awareness Center',
  [NavSection.History]: 'Security History',
  [NavSection.Settings]: 'Settings & Accessibility',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  aiConfigured,
  preferDemoMode,
  onOpenMobileMenu,
  onGoToAnalyzer,
}) => {
  const modeLabel =
    aiConfigured && !preferDemoMode ? 'Live Gemini AI Engine' : 'Demo Analysis Mode';

  return (
    <header className="sticky top-0 z-30 bg-[#050814]/85 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-500 hidden sm:inline whitespace-nowrap">VoiceShield AI</span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">/</span>
          <h1 className="font-display font-semibold text-slate-100 truncate">
            {SECTION_LABELS[activeSection]}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-5 shrink-0">
        <span className="hidden md:inline text-xs text-slate-400 whitespace-nowrap">
          {modeLabel}
        </span>
        <button
          type="button"
          onClick={onGoToAnalyzer}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <AudioWaveform className="w-4 h-4 shrink-0" />
          <span>Analyze Audio</span>
        </button>
      </div>
    </header>
  );
};
