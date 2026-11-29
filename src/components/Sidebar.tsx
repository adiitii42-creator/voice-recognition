import React from 'react';
import {
  AudioWaveform,
  BookOpen,
  History,
  Home,
  KeyRound,
  Settings,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { NavSection } from '../types';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  awarenessScore: number;
  hasActiveAnalysis: boolean;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: NavSection.Home, label: 'Home', icon: Home },
  { id: NavSection.Analyzer, label: 'Voice Analyzer', icon: AudioWaveform },
  { id: NavSection.Assessment, label: 'Risk Assessment', icon: ShieldAlert },
  { id: NavSection.FamilySafeWord, label: 'Family SafeWord', icon: KeyRound },
  { id: NavSection.Awareness, label: 'Scam Awareness', icon: BookOpen },
  { id: NavSection.History, label: 'Security History', icon: History },
  { id: NavSection.Settings, label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  awarenessScore,
  hasActiveAnalysis,
  isOpenMobile,
  onCloseMobile,
}) => {
  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#070C1B]/95 border-r border-slate-800/80 px-4 py-5">
      <div className="flex items-center justify-between px-2 mb-8">
        <button
          type="button"
          onClick={() => handleNavClick(NavSection.Home)}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
        >
          <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <span className="font-display text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap">
            VoiceShield AI
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive
                  ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === NavSection.Assessment && hasActiveAnalysis && (
                <span className="text-[11px] font-mono tabular-nums text-blue-400">Ready</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="pt-5 mt-6 border-t border-slate-800/80 space-y-3 px-1">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium text-slate-400">Awareness Score</span>
          <span className="font-mono text-sm font-semibold tabular-nums text-blue-300">
            {awarenessScore}%
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            style={{ width: `${awarenessScore}%` }}
            className="h-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-300"
          />
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Trust the voice, but verify the identity.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
