import { HYBRID_WEIGHTS, LIMITS, SCORE_THRESHOLDS } from '../config/constants.js';
import type {
  AiRawAnalysis,
  CountryCode,
  GroundingSource,
  HeuristicReport,
  LanguageCode,
  RedFlag,
  ScanAnalysisResult,
  ScanInputType,
  Verdict,
} from '../types/index.js';
import { getReportingInfo } from './countryResources.js';

/** Maps a numeric 0–100 risk score onto the four canonical verdict buckets. */
export function scoreToVerdict(score: number): Verdict {
  if (score > SCORE_THRESHOLDS.LIKELY_SCAM_MAX) return 'Dangerous';
  if (score > SCORE_THRESHOLDS.SUSPICIOUS_MAX) return 'Likely Scam';
  if (score > SCORE_THRESHOLDS.SAFE_MAX) return 'Suspicious';
  return 'Safe';
}

/** Clamps arbitrary numeric input into the valid integer range [0, 100]. */
export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return SCORE_THRESHOLDS.MIN_SCORE;
  return Math.max(SCORE_THRESHOLDS.MIN_SCORE, Math.min(SCORE_THRESHOLDS.MAX_SCORE, Math.round(value)));
}

function mergeRedFlags(ai: AiRawAnalysis, heuristics: HeuristicReport): RedFlag[] {
  const merged: RedFlag[] = ai.redFlags.map((flag) => ({
    title: flag.title,
    explanation: flag.explanation,
    evidence: flag.evidence,
    severity: flag.severity,
    source: 'ai',
  }));

  for (const hf of heuristics.findings) {
    const duplicate = merged.some(
      (f) =>
        f.title.toLowerCase().includes(hf.title.toLowerCase().slice(0, 14)) ||
        (hf.evidence.length > 6 && f.evidence.toLowerCase().includes(hf.evidence.toLowerCase().slice(0, 14)))
    );
    if (!duplicate) {
      merged.push({
        title: hf.title,
        explanation: hf.explanation,
        evidence: hf.evidence,
        severity: hf.severity,
        source: 'heuristic',
      });
    }
  }
  return merged.slice(0, LIMITS.MAX_RED_FLAGS);
}

/**
 * Step 3 of the hybrid pipeline: fuses deterministic local heuristics with Gemini's
 * structured verdict while enforcing safety floors whenever critical signals trigger.
 */
export function mergeHybridAnalysis(params: {
  id: string;
  inputType: ScanInputType;
  language: LanguageCode;
  country: CountryCode;
  analyzedTextSnippet: string;
  heuristics: HeuristicReport;
  ai: AiRawAnalysis;
  groundingSources: GroundingSource[];
  groundingSummary?: string;
}): ScanAnalysisResult {
  const {
    id,
    inputType,
    language,
    country,
    analyzedTextSnippet,
    heuristics,
    ai,
    groundingSources,
    groundingSummary,
  } = params;

  const hScore = clampScore(heuristics.score);
  const aScore = clampScore(ai.riskScore);

  let blended: number;
  if (inputType === 'screenshot' && hScore === 0) {
    blended = aScore;
  } else if (hScore === 0) {
    blended = Math.round(aScore * HYBRID_WEIGHTS.AI_ONLY_SCALE);
  } else {
    const weighted = Math.round(
      aScore * HYBRID_WEIGHTS.AI_WEIGHT + hScore * HYBRID_WEIGHTS.HEURISTIC_WEIGHT
    );
    const maxSignal = Math.max(aScore, hScore);
    blended = Math.round(
      weighted * HYBRID_WEIGHTS.BLENDED_WEIGHT + maxSignal * HYBRID_WEIGHTS.MAX_SIGNAL_WEIGHT
    );
  }

  if (heuristics.criticalTriggered && blended < SCORE_THRESHOLDS.CRITICAL_HYBRID_FLOOR) {
    blended = SCORE_THRESHOLDS.CRITICAL_HYBRID_FLOOR;
  }

  const finalScore = clampScore(blended);

  return {
    id,
    timestamp: new Date().toISOString(),
    inputType,
    language,
    detectedLanguage: ai.detectedLanguage || 'English',
    riskScore: finalScore,
    heuristicScore: hScore,
    aiScore: aScore,
    verdict: scoreToVerdict(finalScore),
    confidence: ai.confidence,
    scamType: ai.scamType,
    headline: ai.headline,
    summary: ai.summary,
    simpleSummary: ai.simpleSummary,
    simpleAction: ai.simpleAction,
    redFlags: mergeRedFlags(ai, heuristics),
    manipulationTactics: ai.manipulationTactics,
    impersonatedEntity: ai.impersonatedEntity ?? heuristics.impersonatedEntity,
    whatToDoNow: ai.whatToDoNow,
    whatNotToDo: ai.whatNotToDo,
    safeVerificationSteps: ai.safeVerificationSteps,
    suggestedSafeReply: ai.suggestedSafeReply || 'Do not reply',
    reportingInfo: getReportingInfo(country),
    saferAlternativeIfLegit: ai.saferAlternativeIfLegit,
    heuristicReport: heuristics,
    groundingSources,
    groundingSummary,
    analysisMode: 'hybrid',
    analyzedTextSnippet,
  };
}

/**
 * Builds a transparent local-heuristics-only result when Gemini fails transiently,
 * explicitly labeling `analysisMode: 'heuristics_fallback'` and attaching a warning banner.
 */
export function buildHeuristicsFallbackResult(params: {
  id: string;
  inputType: ScanInputType;
  language: LanguageCode;
  country: CountryCode;
  analyzedTextSnippet: string;
  heuristics: HeuristicReport;
  warningBanner: string;
}): ScanAnalysisResult {
  const { id, inputType, language, country, analyzedTextSnippet, heuristics, warningBanner } = params;
  const safeFindings = Array.isArray(heuristics?.findings) ? heuristics.findings : [];
  const rawScore = typeof heuristics?.score === 'number' ? heuristics.score : 0;
  const safeScamType = heuristics?.suggestedScamType ?? 'other';
  const safeEntity = heuristics?.impersonatedEntity ?? null;
  const safeBanner =
    typeof warningBanner === 'string' && warningBanner.trim().length > 0
      ? warningBanner.slice(0, 400)
      : 'AI deep analysis could not complete. Showing local heuristic findings only.';

  const riskScore = clampScore(rawScore);
  const verdict = scoreToVerdict(riskScore);

  const headline =
    verdict === 'Dangerous'
      ? 'High-risk scam indicators found — do not click or pay.'
      : verdict === 'Likely Scam'
        ? 'Multiple scam warning signs found — verify independently.'
        : verdict === 'Suspicious'
          ? 'Suspicious patterns noticed — pause before acting.'
          : 'No obvious local red flags found (AI check unavailable).';

  const summary =
    safeFindings.length > 0
      ? `Local security rules flagged ${safeFindings.length} signal(s) commonly linked to ${safeScamType}. Because AI review could not complete, treat this cautiously until confirmed via official channels.`
      : 'Local link and keyword checks found no known red flags, though AI context analysis was unavailable. Double-check unexpected requests through an official app or phone number.';

  const simpleAction =
    riskScore > SCORE_THRESHOLDS.SUSPICIOUS_MAX
      ? 'STOP. Do not click links, share OTPs, or pay. Delete and block this sender.'
      : 'Pause and check directly with the organization using a trusted phone number.';

  return {
    id,
    timestamp: new Date().toISOString(),
    inputType,
    language,
    detectedLanguage: 'Auto',
    riskScore,
    heuristicScore: riskScore,
    aiScore: null,
    verdict,
    confidence: safeFindings.length >= 2 ? 'medium' : 'low',
    scamType: safeScamType,
    headline,
    summary,
    simpleSummary: summary,
    simpleAction,
    redFlags: safeFindings.slice(0, LIMITS.MAX_RED_FLAGS).map((f) => ({
      title: f.title,
      explanation: f.explanation,
      evidence: f.evidence,
      severity: f.severity,
      source: 'heuristic',
    })),
    manipulationTactics: [],
    impersonatedEntity: safeEntity,
    whatToDoNow:
      riskScore > SCORE_THRESHOLDS.SUSPICIOUS_MAX
        ? [
            'Do not click links, download files, or share passwords or OTPs.',
            'Block and report the sender inside SMS, WhatsApp, or email.',
            'If you already clicked or paid, open the Emergency Recovery Wizard now.',
          ]
        : [
            'Verify the sender through the official website or app typed manually.',
            'Avoid sharing codes or payment details over chat or text.',
          ],
    whatNotToDo: [
      'Never share an OTP, UPI PIN, CVV, or banking password.',
      'Never call phone numbers listed inside a suspicious message.',
      'Never install screen-sharing apps (AnyDesk, TeamViewer) for support.',
    ],
    safeVerificationSteps: [
      'Open your official banking or service app directly from your home screen.',
      'Call the support number printed on the back of your card or official website.',
    ],
    suggestedSafeReply: 'Do not reply',
    reportingInfo: getReportingInfo(country),
    saferAlternativeIfLegit:
      'Sign in directly via the official website or mobile app to see if any real notice exists.',
    heuristicReport: {
      score: riskScore,
      findings: safeFindings,
      extractedUrls: Array.isArray(heuristics?.extractedUrls) ? heuristics.extractedUrls : [],
      emailHeaderSummary: heuristics?.emailHeaderSummary,
      suggestedScamType: safeScamType,
      impersonatedEntity: safeEntity,
      criticalTriggered: Boolean(heuristics?.criticalTriggered),
    },
    groundingSources: [],
    analysisMode: 'heuristics_fallback',
    warningBanner: safeBanner,
    analyzedTextSnippet,
  };
}
