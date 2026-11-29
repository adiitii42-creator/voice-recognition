export enum NavSection {
  Home = 'home',
  Analyzer = 'analyzer',
  Assessment = 'assessment',
  FamilySafeWord = 'safeword',
  Awareness = 'awareness',
  History = 'history',
  Settings = 'settings',
}

export enum RiskCategory {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
}

export interface AcousticMetrics {
  durationSec: number;
  sampleRate: number;
  rmsMean: number;
  rmsVariance: number;
  dynamicRangeDb: number;
  zcrMean: number;
  zcrVariance: number;
  silenceRatio: number;
  pauseRegularity: number;
  spectralFlatness: number;
  highFreqRolloffRatio: number;
}

export interface ContextFlags {
  urgentMoneyRequest: boolean;
  asksForOtpOrCredentials: boolean;
  createsPanicOrSecrecy: boolean;
  unverifiedCallerIdentity: boolean;
}

export interface AnalysisResult {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  analyzedAt: string;
  waveformPeaks: number[];
  acousticMetrics: AcousticMetrics;
  contextFlags: ContextFlags;
  analysisMode: 'ai' | 'demo';
  modelUsed: string;
  riskCategory: RiskCategory;
  indicativeScore: number;
  uncertaintyMargin: number;
  confidenceLabel: string;
  transcript: string;
  detectedCharacteristics: string[];
  warningSigns: string[];
  simpleExplanation: string;
  limitationsNote: string;
  recommendedActions: string[];
}

export interface FamilyContact {
  id: string;
  name: string;
  relationship: string;
  savedPhone: string;
  backupChannel: string;
  avatarUrl?: string;
  verificationStatus: 'Verified' | 'Pending Review';
  lastVerifiedAt: string;
  notes: string;
}

export interface SampleScenario {
  id: string;
  title: string;
  subtitle: string;
  durationSec: number;
  script: string;
  ttsStyle: string;
  voiceName: 'Puck' | 'Kore' | 'Charon';
  defaultFlags: ContextFlags;
  profile: 'synthetic-scam' | 'ambiguous-compressed' | 'natural-organic';
}

export interface AwarenessScenarioChoice {
  id: string;
  label: string;
  isSafe: boolean;
  feedback: string;
}

export interface AwarenessScenario {
  id: string;
  title: string;
  callerClaim: string;
  channel: string;
  quote: string;
  choices: AwarenessScenarioChoice[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type BackendStatus = 'checking' | 'connected' | 'unreachable';

export interface AppSettings {
  preferDemoMode: boolean;
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
}
