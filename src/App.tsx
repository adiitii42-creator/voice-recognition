import { useEffect, useMemo, useState } from 'react';
import {
  AnalysisResult,
  AppSettings,
  BackendStatus,
  FamilyContact,
  NavSection,
} from './types';
import { apiUrl, parseJsonResponse } from './utils/api';
import { EDUCATION_TOPICS, INTERACTIVE_SCENARIOS, QUIZ_QUESTIONS } from './data/awarenessData';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { VoiceAnalyzerView } from './components/VoiceAnalyzerView';
import { RiskAssessmentView } from './components/RiskAssessmentView';
import { FamilySafeWordView } from './components/FamilySafeWordView';
import { ScamAwarenessView } from './components/ScamAwarenessView';
import { SecurityHistoryView } from './components/SecurityHistoryView';
import { SettingsView } from './components/SettingsView';

const STORAGE_KEYS = {
  history: 'voiceshield_history_v1',
  contacts: 'voiceshield_contacts_v1',
  safeWord: 'voiceshield_safeword_v1',
  settings: 'voiceshield_settings_v1',
  awareness: 'voiceshield_awareness_v1',
};

const DEFAULT_CONTACTS: FamilyContact[] = [
  {
    id: 'contact-elena',
    name: 'Elena Vance',
    relationship: 'Mother',
    savedPhone: '+1 (555) 234-8910',
    backupChannel: 'Signal Video Call',
    avatarUrl: '/src/assets/images/family_avatar_elena_1795952722490.jpg',
    verificationStatus: 'Verified',
    lastVerifiedAt: '2026-11-20',
    notes: 'Prefers direct callback on landline or Signal video',
  },
  {
    id: 'contact-arthur',
    name: 'Arthur Vance',
    relationship: 'Grandfather',
    savedPhone: '+1 (555) 892-3104',
    backupChannel: 'Call Elena to confirm',
    avatarUrl: '/src/assets/images/family_avatar_arthur_1795952723268.jpg',
    verificationStatus: 'Verified',
    lastVerifiedAt: '2026-11-18',
    notes: 'Practiced SafeWord card taped near home phone',
  },
  {
    id: 'contact-maya',
    name: 'Maya Vance',
    relationship: 'Sister',
    savedPhone: '+1 (555) 471-6022',
    backupChannel: 'FaceTime / Work Email',
    avatarUrl: '/src/assets/images/family_avatar_maya_1795952723425.jpg',
    verificationStatus: 'Pending Review',
    lastVerifiedAt: '2026-11-01',
    notes: 'Travels frequently—confirm location on FaceTime',
  },
];

const DEFAULT_SETTINGS: AppSettings = {
  preferDemoMode: false,
  highContrast: false,
  largeText: false,
  reducedMotion: false,
};

interface AwarenessProgress {
  completedTopicIds: string[];
  completedScenarioIds: string[];
  quizAnswers: Record<string, number>;
  checklistCompletedOnce: boolean;
}

const DEFAULT_AWARENESS: AwarenessProgress = {
  completedTopicIds: ['how-cloning-works'],
  completedScenarioIds: [],
  quizAnswers: {},
  checklistCompletedOnce: false,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>(NavSection.Home);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('checking');

  const [history, setHistory] = useState<AnalysisResult[]>(() =>
    readStorage<AnalysisResult[]>(STORAGE_KEYS.history, [])
  );
  const [activeResult, setActiveResult] = useState<AnalysisResult | null>(() => {
    const saved = readStorage<AnalysisResult[]>(STORAGE_KEYS.history, []);
    return saved[0] || null;
  });
  const [contacts, setContacts] = useState<FamilyContact[]>(() =>
    readStorage<FamilyContact[]>(STORAGE_KEYS.contacts, DEFAULT_CONTACTS)
  );
  const [safeWord, setSafeWord] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.safeWord, 'Cedar Lantern 42')
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    readStorage<AppSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [awareness, setAwareness] = useState<AwarenessProgress>(() =>
    readStorage<AwarenessProgress>(STORAGE_KEYS.awareness, DEFAULT_AWARENESS)
  );

  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;

    const checkHealth = async (allowRetry: boolean) => {
      try {
        const res = await fetch(apiUrl('/api/health'));
        const data = await parseJsonResponse<{ ok?: boolean; aiConfigured?: boolean }>(res);
        if (!cancelled) {
          setAiConfigured(Boolean(data.aiConfigured));
          setBackendStatus('connected');
        }
      } catch {
        if (cancelled) return;
        if (allowRetry) {
          retryTimer = window.setTimeout(() => {
            void checkHealth(false);
          }, 4000);
        } else {
          setAiConfigured(false);
          setBackendStatus('unreachable');
        }
      }
    };

    void checkHealth(true);

    return () => {
      cancelled = true;
      if (retryTimer !== undefined) {
        window.clearTimeout(retryTimer);
      }
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.contacts, JSON.stringify(contacts));
    } catch {
      // Ignore storage quota errors
    }
  }, [contacts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.safeWord, JSON.stringify(safeWord));
    } catch {
      // Ignore storage quota errors
    }
  }, [safeWord]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.awareness, JSON.stringify(awareness));
    } catch {
      // Ignore storage quota errors
    }
  }, [awareness]);

  const awarenessScore = useMemo(() => {
    const topicPts =
      (awareness.completedTopicIds.length / EDUCATION_TOPICS.length) * 30;
    const scenarioPts =
      (awareness.completedScenarioIds.length / INTERACTIVE_SCENARIOS.length) * 25;
    const correctQuiz = QUIZ_QUESTIONS.filter(
      (q) => awareness.quizAnswers[q.id] === q.correctIndex
    ).length;
    const quizPts = (correctQuiz / QUIZ_QUESTIONS.length) * 30;
    const safeWordPts = safeWord.trim().length >= 4 ? 10 : 0;
    const checklistPts = awareness.checklistCompletedOnce ? 5 : 0;
    return Math.min(100, Math.round(topicPts + scenarioPts + quizPts + safeWordPts + checklistPts));
  }, [awareness, safeWord]);

  const handleAnalysisComplete = (result: AnalysisResult) => {
    setHistory((prev) => [result, ...prev].slice(0, 30));
    setActiveResult(result);
    setActiveSection(NavSection.Assessment);
  };

  const handleOpenReport = (result: AnalysisResult) => {
    setActiveResult(result);
    setActiveSection(NavSection.Assessment);
  };

  const handleAddContact = (contact: Omit<FamilyContact, 'id' | 'lastVerifiedAt'>) => {
    const newContact: FamilyContact = {
      ...contact,
      id: `contact-${Date.now()}`,
      lastVerifiedAt: new Date().toISOString().slice(0, 10),
    };
    setContacts((prev) => [...prev, newContact]);
  };

  const handleRemoveContact = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleToggleContactVerified = (id: string) => {
    setContacts((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              verificationStatus:
                c.verificationStatus === 'Verified' ? 'Pending Review' : 'Verified',
              lastVerifiedAt: new Date().toISOString().slice(0, 10),
            }
          : c
      )
    );
  };

  const handleResetAllData = () => {
    setHistory([]);
    setActiveResult(null);
    setContacts(DEFAULT_CONTACTS);
    setSafeWord('Cedar Lantern 42');
    setSettings(DEFAULT_SETTINGS);
    setAwareness(DEFAULT_AWARENESS);
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
  };

  const accessibilityClasses = [
    settings.highContrast ? 'high-contrast' : '',
    settings.largeText ? 'large-text' : '',
    settings.reducedMotion ? 'reduced-motion' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={`min-h-screen bg-[#050814] text-slate-100 flex ${accessibilityClasses}`}
    >
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        awarenessScore={awarenessScore}
        hasActiveAnalysis={Boolean(activeResult)}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          aiConfigured={aiConfigured}
          preferDemoMode={settings.preferDemoMode}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onGoToAnalyzer={() => setActiveSection(NavSection.Analyzer)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto">
          {activeSection === NavSection.Home && (
            <HomeView
              history={history}
              contacts={contacts}
              safeWordSet={safeWord.trim().length > 0}
              awarenessScore={awarenessScore}
              onNavigate={setActiveSection}
              onOpenReport={handleOpenReport}
            />
          )}

          {activeSection === NavSection.Analyzer && (
            <VoiceAnalyzerView
              aiConfigured={aiConfigured}
              preferDemoMode={settings.preferDemoMode}
              onAnalysisComplete={handleAnalysisComplete}
            />
          )}

          {activeSection === NavSection.Assessment && (
            <RiskAssessmentView result={activeResult} onNavigate={setActiveSection} />
          )}

          {activeSection === NavSection.FamilySafeWord && (
            <FamilySafeWordView
              safeWord={safeWord}
              onUpdateSafeWord={setSafeWord}
              contacts={contacts}
              onAddContact={handleAddContact}
              onRemoveContact={handleRemoveContact}
              onToggleContactVerified={handleToggleContactVerified}
              onChecklistCompleted={() =>
                setAwareness((prev) => ({ ...prev, checklistCompletedOnce: true }))
              }
            />
          )}

          {activeSection === NavSection.Awareness && (
            <ScamAwarenessView
              completedTopicIds={awareness.completedTopicIds}
              completedScenarioIds={awareness.completedScenarioIds}
              quizAnswers={awareness.quizAnswers}
              awarenessScore={awarenessScore}
              onMarkTopicRead={(topicId) =>
                setAwareness((prev) =>
                  prev.completedTopicIds.includes(topicId)
                    ? prev
                    : { ...prev, completedTopicIds: [...prev.completedTopicIds, topicId] }
                )
              }
              onCompleteScenario={(scenarioId) =>
                setAwareness((prev) =>
                  prev.completedScenarioIds.includes(scenarioId)
                    ? prev
                    : {
                        ...prev,
                        completedScenarioIds: [...prev.completedScenarioIds, scenarioId],
                      }
                )
              }
              onAnswerQuiz={(questionId, optionIndex) =>
                setAwareness((prev) => ({
                  ...prev,
                  quizAnswers: { ...prev.quizAnswers, [questionId]: optionIndex },
                }))
              }
            />
          )}

          {activeSection === NavSection.History && (
            <SecurityHistoryView
              history={history}
              onOpenReport={handleOpenReport}
              onClearHistory={() => {
                setHistory([]);
                setActiveResult(null);
              }}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === NavSection.Settings && (
            <SettingsView
              aiConfigured={aiConfigured}
              backendStatus={backendStatus}
              settings={settings}
              onUpdateSettings={setSettings}
              onResetAllData={handleResetAllData}
            />
          )}
        </main>

        <footer className="border-t border-slate-800/80 px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl w-full mx-auto">
          <span>VoiceShield AI · Trust the Voice, But Verify the Identity.</span>
          <span>Probabilistic indicators only — always verify independently via a saved contact.</span>
        </footer>
      </div>
    </div>
  );
}
