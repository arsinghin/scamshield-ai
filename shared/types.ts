export type ScanInputType = 'text' | 'url' | 'screenshot' | 'email';

export type LanguageCode = 'en' | 'hi' | 'te';

export type CountryCode = 'IN' | 'US' | 'UK' | 'GLOBAL';

export type Verdict = 'Safe' | 'Suspicious' | 'Likely Scam' | 'Dangerous';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type ScamType =
  | 'phishing'
  | 'smishing'
  | 'fake job offer'
  | 'lottery/prize'
  | 'investment/crypto'
  | 'romance'
  | 'tech support'
  | 'KYC/bank impersonation'
  | 'delivery/parcel'
  | 'UPI/payment request'
  | 'impersonation of authority'
  | 'loan app'
  | 'other';

export type ManipulationTacticName =
  | 'urgency'
  | 'fear'
  | 'authority'
  | 'greed'
  | 'curiosity'
  | 'scarcity'
  | 'trust-building';

export interface RedFlag {
  title: string;
  explanation: string;
  evidence: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  source?: 'heuristic' | 'ai' | 'hybrid';
}

export interface ManipulationTactic {
  tactic: ManipulationTacticName;
  explanation: string;
}

export interface ReportingInfo {
  country: CountryCode;
  primaryHotline: string;
  hotlineLabel: string;
  portalName: string;
  portalUrl: string;
  instructions: string;
}

export interface HeuristicFinding {
  id: string;
  category: 'url' | 'text' | 'email_header';
  title: string;
  explanation: string;
  evidence: string;
  weight: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface EmailHeaderSummary {
  from?: string;
  replyTo?: string;
  returnPath?: string;
  subject?: string;
  spfStatus?: 'pass' | 'fail' | 'softfail' | 'neutral' | 'none' | 'unknown';
  dkimStatus?: 'pass' | 'fail' | 'none' | 'unknown';
  dmarcStatus?: 'pass' | 'fail' | 'none' | 'unknown';
  hasMismatch: boolean;
}

export interface HeuristicReport {
  score: number;
  findings: HeuristicFinding[];
  extractedUrls: string[];
  emailHeaderSummary?: EmailHeaderSummary;
  suggestedScamType: ScamType;
  impersonatedEntity: string | null;
  criticalTriggered: boolean;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ScanAnalysisResult {
  id: string;
  timestamp: string;
  inputType: ScanInputType;
  language: LanguageCode;
  detectedLanguage: string;
  riskScore: number;
  heuristicScore: number;
  aiScore: number | null;
  verdict: Verdict;
  confidence: ConfidenceLevel;
  scamType: ScamType;
  headline: string;
  summary: string;
  simpleSummary: string;
  simpleAction: string;
  redFlags: RedFlag[];
  manipulationTactics: ManipulationTactic[];
  impersonatedEntity: string | null;
  whatToDoNow: string[];
  whatNotToDo: string[];
  safeVerificationSteps: string[];
  suggestedSafeReply: string;
  reportingInfo: ReportingInfo;
  saferAlternativeIfLegit: string;
  heuristicReport: HeuristicReport;
  groundingSources: GroundingSource[];
  groundingSummary?: string;
  analysisMode: 'hybrid' | 'heuristics_fallback';
  warningBanner?: string;
  analyzedTextSnippet: string;
}

export interface ScanRequestPayload {
  inputType: ScanInputType;
  content: string;
  imageBase64?: string;
  imageMimeType?: string;
  language: LanguageCode;
  country: CountryCode;
  useSearchGrounding: boolean;
}

export type RecoveryIncidentType =
  | 'clicked_link'
  | 'entered_password'
  | 'shared_otp'
  | 'sent_money'
  | 'installed_app'
  | 'shared_documents';

export interface RecoveryRequestPayload {
  incidents: RecoveryIncidentType[];
  country: CountryCode;
  language: LanguageCode;
  timeframe: 'just_now' | 'within_hour' | 'today' | 'earlier';
  context?: string;
}

export interface RecoveryActionStep {
  id: string;
  priority: 'immediate' | 'first_hour' | 'evidence_report';
  title: string;
  detail: string;
  timeframeLabel: string;
}

export interface RecoveryPlanResponse {
  urgencyLevel: 'critical' | 'high' | 'moderate';
  headline: string;
  reassurance: string;
  steps: RecoveryActionStep[];
  evidenceChecklist: string[];
  reportingInfo: ReportingInfo;
  mode: 'ai' | 'fallback';
  warningBanner?: string;
}

export interface QuizQuestion {
  id: string;
  channel: 'SMS' | 'WhatsApp' | 'Email' | 'UPI / Payment' | 'Job Message' | 'Delivery Notice';
  sender: string;
  subject?: string;
  message: string;
  isScam: boolean;
  scamType: ScamType | 'legitimate';
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  tells: string[];
  tip: string;
}

export interface QuizRequestPayload {
  language: LanguageCode;
  difficulty: 'easy' | 'medium' | 'hard';
  previousIds?: string[];
}

export interface RedactionItem {
  type: 'phone' | 'email' | 'card' | 'aadhaar' | 'ssn' | 'pan' | 'otp';
  count: number;
}

export interface RedactionResult {
  redactedText: string;
  totalMasked: number;
  items: RedactionItem[];
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  inputType: ScanInputType;
  snippet: string;
  result: ScanAnalysisResult;
}
