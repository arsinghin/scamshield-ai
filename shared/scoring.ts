import { getReportingInfo } from './countryResources.ts';
import type {
  ConfidenceLevel,
  CountryCode,
  GroundingSource,
  HeuristicReport,
  LanguageCode,
  ManipulationTactic,
  RedFlag,
  ScanAnalysisResult,
  ScanInputType,
  ScamType,
  Verdict,
} from './types.ts';

export interface AiRawAnalysis {
  riskScore: number;
  verdict: Verdict;
  confidence: ConfidenceLevel;
  scamType: ScamType;
  detectedLanguage: string;
  headline: string;
  summary: string;
  simpleSummary: string;
  simpleAction: string;
  redFlags: Array<{
    title: string;
    explanation: string;
    evidence: string;
    severity?: 'low' | 'medium' | 'high' | 'critical';
  }>;
  manipulationTactics: ManipulationTactic[];
  impersonatedEntity: string | null;
  whatToDoNow: string[];
  whatNotToDo: string[];
  safeVerificationSteps: string[];
  suggestedSafeReply: string;
  saferAlternativeIfLegit: string;
}

export function scoreToVerdict(score: number): Verdict {
  if (score >= 75) return 'Dangerous';
  if (score >= 50) return 'Likely Scam';
  if (score >= 25) return 'Suspicious';
  return 'Safe';
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Step 3 of the hybrid pipeline: merges deterministic heuristic score + AI score
 * into one consistent, explainable verdict with safety floors for critical triggers.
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

  // For screenshots without text, rely primarily on multimodal AI; otherwise blend hybrid scores
  let blended: number;
  if (inputType === 'screenshot' && hScore === 0) {
    blended = aScore;
  } else if (hScore === 0) {
    // Heuristics found nothing obvious (e.g. subtle social engineering in natural prose): trust AI heavily
    blended = Math.round(aScore * 0.9);
  } else {
    // Both heuristics and AI found signals: weighted blend biased toward the higher risk signal
    const weighted = Math.round(aScore * 0.65 + hScore * 0.35);
    const maxSignal = Math.max(aScore, hScore);
    blended = Math.round(weighted * 0.7 + maxSignal * 0.3);
  }

  if (heuristics.criticalTriggered && blended < 68) {
    blended = Math.max(blended, 68);
  }

  const finalScore = clampScore(blended);
  const verdict = scoreToVerdict(finalScore);

  // Merge AI red flags + any high-value heuristic findings not already covered
  const mergedFlags: RedFlag[] = ai.redFlags.map((flag) => ({
    title: flag.title,
    explanation: flag.explanation,
    evidence: flag.evidence,
    severity: flag.severity ?? (finalScore >= 75 ? 'high' : 'medium'),
    source: 'ai',
  }));

  for (const hf of heuristics.findings) {
    const duplicate = mergedFlags.some(
      (f) =>
        f.title.toLowerCase().includes(hf.title.toLowerCase().slice(0, 14)) ||
        (hf.evidence.length > 6 && f.evidence.toLowerCase().includes(hf.evidence.toLowerCase().slice(0, 14)))
    );
    if (!duplicate) {
      mergedFlags.push({
        title: hf.title,
        explanation: hf.explanation,
        evidence: hf.evidence,
        severity: hf.severity,
        source: 'heuristic',
      });
    }
  }

  return {
    id,
    timestamp: new Date().toISOString(),
    inputType,
    language,
    detectedLanguage: ai.detectedLanguage || 'English',
    riskScore: finalScore,
    heuristicScore: hScore,
    aiScore: aScore,
    verdict,
    confidence: ai.confidence,
    scamType: ai.scamType,
    headline: ai.headline,
    summary: ai.summary,
    simpleSummary: ai.simpleSummary,
    simpleAction: ai.simpleAction,
    redFlags: mergedFlags.slice(0, 10),
    manipulationTactics: ai.manipulationTactics,
    impersonatedEntity: ai.impersonatedEntity || heuristics.impersonatedEntity,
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
 * Transparent heuristics-only fallback when Gemini is temporarily unavailable
 * (network timeout, quota, or transient error). Clearly marks mode and warningBanner.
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
  const riskScore = clampScore(heuristics.score);
  const verdict = scoreToVerdict(riskScore);
  const reportingInfo = getReportingInfo(country);

  const headline =
    verdict === 'Dangerous'
      ? 'High-risk scam indicators detected — do not click or pay.'
      : verdict === 'Likely Scam'
        ? 'Multiple scam warning signs found — verify independently.'
        : verdict === 'Suspicious'
          ? 'Some suspicious patterns detected — proceed carefully.'
          : 'No obvious local scam patterns found (AI check unavailable).';

  const summary =
    heuristics.findings.length > 0
      ? `Local security rules detected ${heuristics.findings.length} warning signal(s) commonly associated with ${heuristics.suggestedScamType} attempts. Because AI deep-analysis could not complete, treat this content cautiously until verified through official channels.`
      : 'Local URL and keyword checks did not detect known red flags, though deeper AI context analysis was unavailable. Always double-check unexpected requests through an official app or phone number.';

  const simpleAction =
    riskScore >= 50
      ? 'STOP. Do NOT click any link, share OTP, or send money. Delete and block this sender.'
      : 'Be careful. Check directly with the company or person using a trusted phone number before acting.';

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
    confidence: heuristics.findings.length >= 2 ? 'medium' : 'low',
    scamType: heuristics.suggestedScamType,
    headline,
    summary,
    simpleSummary: summary,
    simpleAction,
    redFlags: heuristics.findings.map((f) => ({
      title: f.title,
      explanation: f.explanation,
      evidence: f.evidence,
      severity: f.severity,
      source: 'heuristic',
    })),
    manipulationTactics: [],
    impersonatedEntity: heuristics.impersonatedEntity,
    whatToDoNow:
      riskScore >= 50
        ? [
            'Do not click links, download files, or enter passwords or OTPs.',
            'Block and report the sender inside SMS, WhatsApp, or your email app.',
            'If you already interacted or paid, open the Emergency Recovery Wizard immediately.',
          ]
        : [
            'Verify the sender through the official website or app typed manually.',
            'Avoid sharing sensitive codes or financial details over chat or SMS.',
          ],
    whatNotToDo: [
      'Never share an OTP, UPI PIN, CVV, or banking password.',
      'Never call phone numbers listed inside a suspicious message.',
      'Never install screen-sharing apps (AnyDesk, TeamViewer) for support.',
    ],
    safeVerificationSteps: [
      'Open your official banking or service app directly from your home screen.',
      'Call the customer care number printed on the back of your card or official website.',
    ],
    suggestedSafeReply: 'Do not reply',
    reportingInfo,
    saferAlternativeIfLegit:
      'Log in directly via the official website or mobile app (never through the message link) to check if any real alert exists.',
    heuristicReport: heuristics,
    groundingSources: [],
    analysisMode: 'heuristics_fallback',
    warningBanner,
    analyzedTextSnippet,
  };
}
