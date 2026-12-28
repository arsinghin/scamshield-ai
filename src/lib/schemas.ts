import { z } from 'zod';
import { LIMITS } from '../config/constants.js';

/**
 * Shared runtime validation schemas used by both the browser client and
 * Vercel serverless API handlers so request/response contracts stay in lockstep.
 */

export const scanInputTypeSchema = z.enum(['text', 'url', 'screenshot', 'email']);
export const languageCodeSchema = z.enum(['en', 'hi', 'te']);
export const countryCodeSchema = z.enum(['IN', 'US', 'UK', 'GLOBAL']);
export const verdictSchema = z.enum(['Safe', 'Suspicious', 'Likely Scam', 'Dangerous']);
export const confidenceLevelSchema = z.enum(['low', 'medium', 'high']);
export const severitySchema = z.enum(['low', 'medium', 'high', 'critical']);

export const scamTypeSchema = z.enum([
  'phishing',
  'smishing',
  'fake job offer',
  'lottery/prize',
  'investment/crypto',
  'romance',
  'tech support',
  'KYC/bank impersonation',
  'delivery/parcel',
  'UPI/payment request',
  'impersonation of authority',
  'loan app',
  'other',
]);

export const manipulationTacticNameSchema = z.enum([
  'urgency',
  'fear',
  'authority',
  'greed',
  'curiosity',
  'scarcity',
  'trust-building',
]);

export const redFlagSchema = z.object({
  title: z.string().min(1).max(160),
  explanation: z.string().min(1).max(460),
  evidence: z.string().max(260),
  severity: severitySchema,
  source: z.enum(['heuristic', 'ai', 'hybrid']).optional(),
});

export const manipulationTacticSchema = z.object({
  tactic: manipulationTacticNameSchema,
  explanation: z.string().min(1).max(300),
});

export const reportingInfoSchema = z.object({
  country: countryCodeSchema,
  primaryHotline: z.string().min(1),
  hotlineLabel: z.string().min(1),
  portalName: z.string().min(1),
  portalUrl: z.string().url(),
  instructions: z.string().min(1),
});

export const heuristicFindingSchema = z.object({
  id: z.string().min(1),
  category: z.enum(['url', 'text', 'email_header']),
  title: z.string().min(1),
  explanation: z.string().min(1),
  evidence: z.string(),
  weight: z.number().min(0).max(100),
  severity: severitySchema,
});

export const emailHeaderSummarySchema = z.object({
  from: z.string().optional(),
  replyTo: z.string().optional(),
  returnPath: z.string().optional(),
  subject: z.string().optional(),
  spfStatus: z.enum(['pass', 'fail', 'softfail', 'neutral', 'none', 'unknown']).optional(),
  dkimStatus: z.enum(['pass', 'fail', 'none', 'unknown']).optional(),
  dmarcStatus: z.enum(['pass', 'fail', 'none', 'unknown']).optional(),
  hasMismatch: z.boolean(),
});

export const heuristicReportSchema = z.object({
  score: z.number().min(0).max(100),
  findings: z.array(heuristicFindingSchema).max(50),
  extractedUrls: z.array(z.string().max(2048)).max(LIMITS.MAX_EXTRACTED_URLS),
  emailHeaderSummary: emailHeaderSummarySchema.optional(),
  suggestedScamType: scamTypeSchema,
  impersonatedEntity: z.string().nullable(),
  criticalTriggered: z.boolean(),
});

export const groundingSourceSchema = z.object({
  title: z.string().min(1),
  uri: z.string().url(),
});

/** Validates raw structured JSON returned by Gemini before merging with local rules. */
export const aiRawAnalysisSchema = z.object({
  riskScore: z.number().min(0).max(100),
  verdict: verdictSchema,
  confidence: confidenceLevelSchema,
  scamType: scamTypeSchema,
  detectedLanguage: z.string().min(1).max(60).default('Auto'),
  headline: z.string().min(1).max(240),
  summary: z.string().min(1).max(650),
  simpleSummary: z.string().min(1).max(450),
  simpleAction: z.string().min(1).max(280),
  redFlags: z
    .array(
      z.object({
        title: z.string().min(1).max(160),
        explanation: z.string().min(1).max(460),
        evidence: z.string().max(260).default(''),
        severity: severitySchema.default('medium'),
      })
    )
    .max(LIMITS.MAX_RED_FLAGS),
  manipulationTactics: z.array(manipulationTacticSchema).max(10).default([]),
  impersonatedEntity: z.string().max(120).nullable().optional().default(null),
  whatToDoNow: z.array(z.string().min(1)).max(10),
  whatNotToDo: z.array(z.string().min(1)).max(10).default([]),
  safeVerificationSteps: z.array(z.string().min(1)).max(10).default([]),
  suggestedSafeReply: z.string().max(280).default('Do not reply'),
  saferAlternativeIfLegit: z.string().max(400).default(''),
});

export const scanAnalysisResultSchema = z.object({
  id: z.string().min(1),
  timestamp: z.string().min(1),
  inputType: scanInputTypeSchema,
  language: languageCodeSchema,
  detectedLanguage: z.string(),
  riskScore: z.number().min(0).max(100),
  heuristicScore: z.number().min(0).max(100),
  aiScore: z.number().min(0).max(100).nullable(),
  verdict: verdictSchema,
  confidence: confidenceLevelSchema,
  scamType: scamTypeSchema,
  headline: z.string(),
  summary: z.string(),
  simpleSummary: z.string(),
  simpleAction: z.string(),
  redFlags: z.array(redFlagSchema),
  manipulationTactics: z.array(manipulationTacticSchema),
  impersonatedEntity: z.string().nullable(),
  whatToDoNow: z.array(z.string()),
  whatNotToDo: z.array(z.string()),
  safeVerificationSteps: z.array(z.string()),
  suggestedSafeReply: z.string(),
  reportingInfo: reportingInfoSchema,
  saferAlternativeIfLegit: z.string(),
  heuristicReport: heuristicReportSchema,
  groundingSources: z.array(groundingSourceSchema),
  groundingSummary: z.string().optional(),
  analysisMode: z.enum(['hybrid', 'heuristics_fallback']),
  warningBanner: z.string().optional(),
  analyzedTextSnippet: z.string(),
});

export const allowedImageMimeSchema = z.enum(['image/jpeg', 'image/png', 'image/webp']);

export const scanRequestSchema = z
  .object({
    inputType: scanInputTypeSchema,
    content: z.string().max(LIMITS.MAX_TEXT_CHARS).default(''),
    imageBase64: z
      .string()
      .max(Math.ceil(LIMITS.MAX_IMAGE_BYTES * 1.4))
      .optional(),
    imageMimeType: allowedImageMimeSchema.optional(),
    language: languageCodeSchema.default('en'),
    country: countryCodeSchema.default('IN'),
    useSearchGrounding: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.inputType === 'screenshot') {
      if (!data.imageBase64 || !data.imageMimeType) {
        ctx.addIssue({
          code: 'custom',
          path: ['imageBase64'],
          message: 'Please upload a valid PNG, JPEG, or WebP screenshot.',
        });
      }
    } else if (data.content.trim().length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['content'],
        message: 'Please provide text, a URL, or an email to analyze.',
      });
    }
  });

export const recoveryIncidentTypeSchema = z.enum([
  'clicked_link',
  'entered_password',
  'shared_otp',
  'sent_money',
  'installed_app',
  'shared_documents',
]);

export const recoveryTimeframeSchema = z.enum(['just_now', 'within_hour', 'today', 'earlier']);

export const recoveryRequestSchema = z.object({
  incidents: z
    .array(recoveryIncidentTypeSchema)
    .min(1, 'Select at least one incident type to build your recovery plan.')
    .max(LIMITS.MAX_RECOVERY_INCIDENTS)
    .transform((items) => Array.from(new Set(items))),
  country: countryCodeSchema.default('IN'),
  language: languageCodeSchema.default('en'),
  timeframe: recoveryTimeframeSchema.default('just_now'),
  context: z.string().max(LIMITS.MAX_CONTEXT_CHARS).optional(),
});

export const recoveryActionStepSchema = z.object({
  id: z.string().min(1),
  priority: z.enum(['immediate', 'first_hour', 'evidence_report']),
  title: z.string().min(1),
  detail: z.string().min(1),
  timeframeLabel: z.string().min(1),
});

export const aiRecoveryRawSchema = z.object({
  urgencyLevel: z.enum(['critical', 'high', 'moderate']),
  headline: z.string().min(1),
  reassurance: z.string().min(1),
  steps: z.array(recoveryActionStepSchema).min(1).max(8),
  evidenceChecklist: z.array(z.string().min(1)).max(8),
});

export const recoveryPlanResponseSchema = aiRecoveryRawSchema.extend({
  reportingInfo: reportingInfoSchema,
  mode: z.enum(['ai', 'fallback']),
  warningBanner: z.string().optional(),
});

export const quizDifficultySchema = z.enum(['easy', 'medium', 'hard']);

export const quizChannelSchema = z.enum([
  'SMS',
  'WhatsApp',
  'Email',
  'UPI / Payment',
  'Job Message',
  'Delivery Notice',
]);

export const quizRequestSchema = z.object({
  language: languageCodeSchema.default('en'),
  difficulty: quizDifficultySchema.default('medium'),
  previousIds: z.array(z.string()).max(20).optional(),
});

export const aiQuizRawSchema = z.object({
  channel: quizChannelSchema,
  sender: z.string().min(1).max(140),
  subject: z.string().max(160).nullable().optional(),
  message: z.string().min(1).max(1000),
  isScam: z.boolean(),
  scamType: z.union([scamTypeSchema, z.literal('legitimate')]),
  explanation: z.string().min(1).max(550),
  tells: z.array(z.string().min(1)).max(6),
  tip: z.string().min(1).max(260),
});

export const quizQuestionSchema = aiQuizRawSchema.extend({
  id: z.string().min(1),
  difficulty: quizDifficultySchema,
  subject: z.string().optional(),
});

export const healthResponseSchema = z.object({
  ok: z.boolean(),
  configured: z.boolean(),
  timestamp: z.string().min(1),
});

export const apiErrorPayloadSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
  }),
});
