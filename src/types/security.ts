export type NavSectionId =
  | 'overview'
  | 'analyzer'
  | 'generator'
  | 'accounts'
  | 'risk-lab'
  | 'copilot'
  | 'education'
  | 'settings';

export type AccountCategory =
  | 'Email'
  | 'Banking'
  | 'Social Media'
  | 'Education'
  | 'Cloud Storage'
  | 'Shopping'
  | 'Entertainment'
  | 'Other';

export type AccountCriticality = 'Low' | 'Medium' | 'High' | 'Critical';

export type PasswordStatus =
  | 'Unique Strong'
  | 'Unique Average'
  | 'Reused'
  | 'Breached';

export type MfaMethod =
  | 'None'
  | 'SMS'
  | 'Authenticator App'
  | 'Hardware Key / Passkey';

export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Critical';

export type BreachAccountStatus =
  | 'Unchecked'
  | 'No match found'
  | 'Compromised'
  | 'Check unavailable';

export interface AccountRecord {
  id: string;
  alias: string;
  category: AccountCategory;
  criticality: AccountCriticality;
  passwordStatus: PasswordStatus;
  breachStatus?: BreachAccountStatus;
  breachCheckedAt?: string;
  mfaEnabled: boolean;
  mfaMethod: MfaMethod;
  recoveryReviewed: boolean;
  unknownDevicesReviewed: boolean;
  suspiciousActivity: boolean;
  activeSessionsReviewed: boolean;
  updatedAt: string;
}

export interface RiskFactor {
  id: string;
  label: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  penalty: number;
  explanation: string;
  recommendation: string;
}

export interface AccountAssessment {
  accountId: string;
  alias: string;
  category: AccountCategory;
  criticality: AccountCriticality;
  riskScore: number; // 0 = safest, 100 = highest risk
  protectionScore: number; // 100 - riskScore
  riskLevel: RiskLevel;
  factors: RiskFactor[];
}

export interface PriorityRecommendation {
  id: string;
  accountId: string;
  accountAlias: string;
  category: AccountCategory;
  criticality: AccountCriticality;
  title: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  priorityWeight: number;
  explanation: string;
  actionLabel: string;
  impactPoints: number;
}

export interface SecurityAssessmentSnapshot {
  overallProtectionScore: number;
  postureLabel: 'Strong Posture' | 'Moderate Posture' | 'Needs Attention' | 'Critical Exposure';
  totalAccounts: number;
  attentionCount: number;
  weakPasswordCount: number;
  reusedCount: number;
  breachedCount: number;
  suspiciousCount: number;
  mfaEnabledCount: number;
  mfaAdoptionPercent: number;
  riskDistribution: {
    Low: number;
    Moderate: number;
    High: number;
    Critical: number;
  };
  accountAssessments: AccountAssessment[];
  recommendations: PriorityRecommendation[];
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  action: string;
  detail: string;
  type: 'info' | 'improved' | 'warning' | 'scenario';
}

export interface PasswordMatchDetail {
  pattern: string;
  label: string;
  note: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Info';
}

export type PasswordClassification =
  | 'Very Weak'
  | 'Weak'
  | 'Fair'
  | 'Strong'
  | 'Very Strong';

export interface PasswordAnalysisResult {
  isEmpty: boolean;
  score: number; // 0-100 calibrated from zxcvbn-ts guessesLog10
  zxcvbnScore: 0 | 1 | 2 | 3 | 4;
  guessesLog10: number;
  classification: PasswordClassification;
  length: number;
  effectiveLength: number;
  hasUnicode: boolean;
  hasWhitespace: boolean;
  estimatedEntropyBits: number;
  guessingDifficultyLabel: string;
  offlineEstimateNote: string;
  onlineEstimateNote: string;
  warning: string;
  matches: PasswordMatchDetail[];
  positives: string[];
  recommendations: string[];
  engine: 'zxcvbn-ts';
}

export type BreachCheckState =
  | { status: 'idle' }
  | { status: 'checking'; prefix: string }
  | { status: 'not-found'; prefix: string; checkedAt: string }
  | { status: 'found'; prefix: string; count: number; checkedAt: string }
  | { status: 'unavailable'; prefix?: string; message: string };

export interface SanitizedCopilotPayload {
  question: string;
  questionKind: 'preset' | 'custom';
  customQuestionConsent: boolean;
  overallScore: number;
  totalAccounts: number;
  mfaAdoptionPercent: number;
  breachedCount: number;
  reusedCount: number;
  suspiciousCount: number;
  accounts: Array<{
    label: string;
    category: AccountCategory;
    criticality: AccountCriticality;
    passwordStatus: PasswordStatus;
    breachStatus: BreachAccountStatus;
    mfaEnabled: boolean;
    mfaMethod: MfaMethod;
    recoveryReviewed: boolean;
    unknownDevicesReviewed: boolean;
    suspiciousActivity: boolean;
    activeSessionsReviewed: boolean;
    riskScore: number;
    riskLevel: RiskLevel;
  }>;
}

export interface AIAdviceResponse {
  securitySummary: string;
  mainRiskFactors: string[];
  topPriorityActions: Array<{
    title: string;
    priority: 'Critical' | 'High' | 'Medium' | 'Low';
    explanation: string;
    steps: string[];
  }>;
  protectionImprovements: string[];
  securityReferences: Array<{
    title: string;
    detail: string;
  }>;
}

export interface CopilotMessage {
  id: string;
  question: string;
  source: 'gemini' | 'local-advisor';
  model?: string | null;
  fallbackReason?: string;
  createdAt: string;
  advice: AIAdviceResponse;
}

export type DemoScenarioId = 'student' | 'personal' | 'exposure';

export interface EducationTopic {
  id: string;
  title: string;
  category: string;
  summary: string;
  whyItMatters: string;
  example: string;
  steps: string[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'critical';
}
