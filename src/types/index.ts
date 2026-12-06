import type { z } from 'zod';
import type {
  aiQuizRawSchema,
  aiRawAnalysisSchema,
  aiRecoveryRawSchema,
  apiErrorPayloadSchema,
  confidenceLevelSchema,
  countryCodeSchema,
  emailHeaderSummarySchema,
  groundingSourceSchema,
  healthResponseSchema,
  heuristicFindingSchema,
  heuristicReportSchema,
  languageCodeSchema,
  manipulationTacticNameSchema,
  manipulationTacticSchema,
  quizChannelSchema,
  quizDifficultySchema,
  quizQuestionSchema,
  quizRequestSchema,
  recoveryActionStepSchema,
  recoveryIncidentTypeSchema,
  recoveryPlanResponseSchema,
  recoveryRequestSchema,
  recoveryTimeframeSchema,
  redFlagSchema,
  reportingInfoSchema,
  scanAnalysisResultSchema,
  scanInputTypeSchema,
  scanRequestSchema,
  scamTypeSchema,
  severitySchema,
  verdictSchema,
} from '../lib/schemas.js';

/** Domain types inferred directly from shared Zod schemas to guarantee single source of truth. */
export type ScanInputType = z.infer<typeof scanInputTypeSchema>;
export type LanguageCode = z.infer<typeof languageCodeSchema>;
export type CountryCode = z.infer<typeof countryCodeSchema>;
export type Verdict = z.infer<typeof verdictSchema>;
export type ConfidenceLevel = z.infer<typeof confidenceLevelSchema>;
export type Severity = z.infer<typeof severitySchema>;
export type ScamType = z.infer<typeof scamTypeSchema>;
export type ManipulationTacticName = z.infer<typeof manipulationTacticNameSchema>;
export type RedFlag = z.infer<typeof redFlagSchema>;
export type ManipulationTactic = z.infer<typeof manipulationTacticSchema>;
export type ReportingInfo = z.infer<typeof reportingInfoSchema>;
export type HeuristicFinding = z.infer<typeof heuristicFindingSchema>;
export type EmailHeaderSummary = z.infer<typeof emailHeaderSummarySchema>;
export type HeuristicReport = z.infer<typeof heuristicReportSchema>;
export type GroundingSource = z.infer<typeof groundingSourceSchema>;
export type AiRawAnalysis = z.infer<typeof aiRawAnalysisSchema>;
export type ScanAnalysisResult = z.infer<typeof scanAnalysisResultSchema>;
export type ScanRequestPayload = z.infer<typeof scanRequestSchema>;
export type RecoveryIncidentType = z.infer<typeof recoveryIncidentTypeSchema>;
export type RecoveryTimeframe = z.infer<typeof recoveryTimeframeSchema>;
export type RecoveryRequestPayload = z.infer<typeof recoveryRequestSchema>;
export type RecoveryActionStep = z.infer<typeof recoveryActionStepSchema>;
export type AiRecoveryRaw = z.infer<typeof aiRecoveryRawSchema>;
export type RecoveryPlanResponse = z.infer<typeof recoveryPlanResponseSchema>;
export type QuizDifficulty = z.infer<typeof quizDifficultySchema>;
export type QuizChannel = z.infer<typeof quizChannelSchema>;
export type QuizRequestPayload = z.infer<typeof quizRequestSchema>;
export type AiQuizRaw = z.infer<typeof aiQuizRawSchema>;
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type ApiErrorPayload = z.infer<typeof apiErrorPayloadSchema>;

/** Navigation route identifiers managed via URL hash so deep links never 404 on static hosts. */
export type AppRoute = 'scanner' | 'recovery' | 'quiz' | 'trends' | 'playbook' | 'accessibility';

/** Summary of a single PII category masked by Privacy Shield. */
export interface RedactionItem {
  type: 'phone' | 'email' | 'card' | 'aadhaar' | 'ssn' | 'pan' | 'otp';
  count: number;
}

/** Result returned by Privacy Shield local PII redaction. */
export interface RedactionResult {
  redactedText: string;
  totalMasked: number;
  items: RedactionItem[];
}

/** Local scan record stored exclusively inside browser localStorage. */
export interface HistoryEntry {
  id: string;
  timestamp: string;
  inputType: ScanInputType;
  snippet: string;
  result: ScanAnalysisResult;
}

/** Persistent Scam IQ simulator statistics stored locally in the browser. */
export interface QuizStats {
  scamIq: number;
  streak: number;
  bestStreak: number;
  answered: number;
  correct: number;
}

/** Theme preference persisted locally; `system` follows OS color-scheme media query. */
export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
