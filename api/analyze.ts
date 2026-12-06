import { ThinkingLevel, Type, type Schema } from '@google/genai';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getReportingInfo } from '../shared/countryResources.ts';
import { runHeuristics } from '../shared/heuristics.ts';
import {
  buildHeuristicsFallbackResult,
  mergeHybridAnalysis,
  type AiRawAnalysis,
} from '../shared/scoring.ts';
import type {
  ConfidenceLevel,
  CountryCode,
  GroundingSource,
  LanguageCode,
  ManipulationTacticName,
  ScanInputType,
  ScamType,
  Verdict,
} from '../shared/types.ts';
import {
  applySecurityHeaders,
  checkRateLimit,
  createGeminiClient,
  extractJsonString,
  GEMINI_MODEL,
  getApiKey,
  languageName,
  withTimeout,
} from './_lib/gemini.ts';

const VALID_INPUT_TYPES = new Set<ScanInputType>(['text', 'url', 'screenshot', 'email']);
const VALID_LANGUAGES = new Set<LanguageCode>(['en', 'hi', 'te']);
const VALID_COUNTRIES = new Set<CountryCode>(['IN', 'US', 'UK', 'GLOBAL']);
const VALID_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_TEXT_CHARS = 25_000;
const MAX_IMAGE_BASE64_BYTES = 4 * 1024 * 1024;

const VALID_SCAM_TYPES = new Set<ScamType>([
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

const VALID_TACTICS = new Set<ManipulationTacticName>([
  'urgency',
  'fear',
  'authority',
  'greed',
  'curiosity',
  'scarcity',
  'trust-building',
]);

const ANALYSIS_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    riskScore: { type: Type.INTEGER, description: 'Risk score from 0 (completely safe) to 100 (confirmed dangerous scam).' },
    verdict: {
      type: Type.STRING,
      enum: ['Safe', 'Suspicious', 'Likely Scam', 'Dangerous'],
    },
    confidence: {
      type: Type.STRING,
      enum: ['low', 'medium', 'high'],
    },
    scamType: {
      type: Type.STRING,
      enum: [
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
      ],
    },
    detectedLanguage: { type: Type.STRING, description: 'Detected language of the submitted content.' },
    headline: { type: Type.STRING, description: 'Clear one-line verdict understandable in 5 seconds.' },
    summary: { type: Type.STRING, description: 'Plain-language explanation in exactly 2 clear sentences.' },
    simpleSummary: { type: Type.STRING, description: 'Very simple 1-2 sentence explanation suitable for elderly or non-technical family members.' },
    simpleAction: { type: Type.STRING, description: 'One unmistakable single-sentence instruction for Family Mode.' },
    redFlags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          explanation: { type: Type.STRING },
          evidence: { type: Type.STRING, description: 'Exact verbatim phrase, URL, or detail copied from the input.' },
          severity: { type: Type.STRING, enum: ['low', 'medium', 'high', 'critical'] },
        },
        required: ['title', 'explanation', 'evidence', 'severity'],
      },
    },
    manipulationTactics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tactic: {
            type: Type.STRING,
            enum: ['urgency', 'fear', 'authority', 'greed', 'curiosity', 'scarcity', 'trust-building'],
          },
          explanation: { type: Type.STRING },
        },
        required: ['tactic', 'explanation'],
      },
    },
    impersonatedEntity: {
      type: Type.STRING,
      nullable: true,
      description: 'Brand, bank, courier, or government authority being impersonated, or null if none.',
    },
    whatToDoNow: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Ordered, concrete next steps the user should take right now.',
    },
    whatNotToDo: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Clear warnings of actions to strictly avoid.',
    },
    safeVerificationSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'How to independently verify this claim via official channels.',
    },
    suggestedSafeReply: {
      type: Type.STRING,
      description: 'A short safe reply message, or "Do not reply" when engaging is unsafe.',
    },
    saferAlternativeIfLegit: {
      type: Type.STRING,
      description: 'How to safely confirm or complete the action if the message could be genuine.',
    },
  },
  required: [
    'riskScore',
    'verdict',
    'confidence',
    'scamType',
    'detectedLanguage',
    'headline',
    'summary',
    'simpleSummary',
    'simpleAction',
    'redFlags',
    'manipulationTactics',
    'whatToDoNow',
    'whatNotToDo',
    'safeVerificationSteps',
    'suggestedSafeReply',
    'saferAlternativeIfLegit',
  ],
};

function validateAiPayload(raw: unknown): AiRawAnalysis | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.riskScore !== 'number' || !Number.isFinite(obj.riskScore)) return null;
  if (typeof obj.headline !== 'string' || typeof obj.summary !== 'string') return null;
  if (!Array.isArray(obj.redFlags) || !Array.isArray(obj.whatToDoNow)) return null;

  const verdict: Verdict =
    obj.verdict === 'Safe' ||
    obj.verdict === 'Suspicious' ||
    obj.verdict === 'Likely Scam' ||
    obj.verdict === 'Dangerous'
      ? obj.verdict
      : 'Suspicious';

  const confidence: ConfidenceLevel =
    obj.confidence === 'low' || obj.confidence === 'medium' || obj.confidence === 'high'
      ? obj.confidence
      : 'medium';

  const scamType: ScamType =
    typeof obj.scamType === 'string' && VALID_SCAM_TYPES.has(obj.scamType as ScamType)
      ? (obj.scamType as ScamType)
      : 'other';

  const redFlags = obj.redFlags
    .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
    .map((f) => ({
      title: String(f.title ?? 'Suspicious signal').slice(0, 140),
      explanation: String(f.explanation ?? '').slice(0, 420),
      evidence: String(f.evidence ?? '').slice(0, 220),
      severity:
        f.severity === 'low' ||
        f.severity === 'medium' ||
        f.severity === 'high' ||
        f.severity === 'critical'
          ? (f.severity as 'low' | 'medium' | 'high' | 'critical')
          : ('medium' as const),
    }))
    .filter((f) => f.title && f.explanation);

  const manipulationTactics = (Array.isArray(obj.manipulationTactics) ? obj.manipulationTactics : [])
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .filter((t) => typeof t.tactic === 'string' && VALID_TACTICS.has(t.tactic as ManipulationTacticName))
    .map((t) => ({
      tactic: t.tactic as ManipulationTacticName,
      explanation: String(t.explanation ?? '').slice(0, 260),
    }));

  const toStringList = (val: unknown): string[] =>
    Array.isArray(val)
      ? val.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).slice(0, 8)
      : [];

  return {
    riskScore: obj.riskScore,
    verdict,
    confidence,
    scamType,
    detectedLanguage: typeof obj.detectedLanguage === 'string' ? obj.detectedLanguage : 'Auto',
    headline: obj.headline.slice(0, 220),
    summary: obj.summary.slice(0, 600),
    simpleSummary:
      typeof obj.simpleSummary === 'string' && obj.simpleSummary.trim()
        ? obj.simpleSummary.slice(0, 400)
        : obj.summary.slice(0, 400),
    simpleAction:
      typeof obj.simpleAction === 'string' && obj.simpleAction.trim()
        ? obj.simpleAction.slice(0, 240)
        : 'Do not click links or send money. Verify with someone you trust.',
    redFlags,
    manipulationTactics,
    impersonatedEntity:
      typeof obj.impersonatedEntity === 'string' && obj.impersonatedEntity.trim()
        ? obj.impersonatedEntity.slice(0, 120)
        : null,
    whatToDoNow: toStringList(obj.whatToDoNow),
    whatNotToDo: toStringList(obj.whatNotToDo),
    safeVerificationSteps: toStringList(obj.safeVerificationSteps),
    suggestedSafeReply:
      typeof obj.suggestedSafeReply === 'string' && obj.suggestedSafeReply.trim()
        ? obj.suggestedSafeReply.slice(0, 260)
        : 'Do not reply',
    saferAlternativeIfLegit:
      typeof obj.saferAlternativeIfLegit === 'string' && obj.saferAlternativeIfLegit.trim()
        ? obj.saferAlternativeIfLegit.slice(0, 360)
        : 'Open the official app or website directly (never via the message link) to confirm.',
  };
}

async function runOptionalSearchGrounding(
  ai: ReturnType<typeof createGeminiClient>,
  urls: string[],
  impersonatedEntity: string | null,
  inputType: ScanInputType
): Promise<{ sources: GroundingSource[]; summary?: string }> {
  const target = urls[0] || impersonatedEntity;
  if (!target) return { sources: [] };

  try {
    const queryPrompt =
      inputType === 'url' || urls.length > 0
        ? `Check if this domain/URL is officially owned by the brand it references or associated with phishing/scam warnings: "${urls[0]}". Reply in 2 concise factual sentences.`
        : `Verify the official customer support domain and scam advisories for "${impersonatedEntity}". Reply in 2 concise factual sentences.`;

    const response = await withTimeout(
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: queryPrompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      6500,
      'Search grounding'
    );

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources: GroundingSource[] = [];
    const seen = new Set<string>();

    for (const chunk of chunks) {
      const web = chunk.web;
      if (web?.uri && !seen.has(web.uri)) {
        try {
          const parsed = new URL(web.uri);
          if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            seen.add(web.uri);
            sources.push({
              title: web.title || parsed.hostname,
              uri: web.uri,
            });
          }
        } catch {
          // Skip invalid URIs
        }
      }
    }

    return {
      sources: sources.slice(0, 4),
      summary: response.text?.trim().slice(0, 450),
    };
  } catch {
    // Graceful degradation when search grounding is unavailable or times out
    return { sources: [] };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  applySecurityHeaders(res);

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  if (!checkRateLimit(req)) {
    res.status(429).json({ error: 'Too many requests. Please wait a minute before scanning again.' });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const inputType = body.inputType as ScanInputType;
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : undefined;
  const imageMimeType = typeof body.imageMimeType === 'string' ? body.imageMimeType.trim() : undefined;
  const language: LanguageCode = VALID_LANGUAGES.has(body.language as LanguageCode)
    ? (body.language as LanguageCode)
    : 'en';
  const country: CountryCode = VALID_COUNTRIES.has(body.country as CountryCode)
    ? (body.country as CountryCode)
    : 'IN';
  const useSearchGrounding = body.useSearchGrounding !== false;

  if (!VALID_INPUT_TYPES.has(inputType)) {
    res.status(400).json({ error: 'Invalid scan inputType.' });
    return;
  }

  if (inputType === 'screenshot') {
    if (!imageBase64 || !imageMimeType || !VALID_MIMES.has(imageMimeType)) {
      res.status(400).json({ error: 'Please upload a valid PNG, JPEG, or WebP screenshot.' });
      return;
    }
    if (imageBase64.length > MAX_IMAGE_BASE64_BYTES * 1.4) {
      res.status(413).json({ error: 'Screenshot exceeds the 4 MB limit.' });
      return;
    }
  } else {
    if (!content) {
      res.status(400).json({ error: 'Please provide text, a URL, or an email to analyze.' });
      return;
    }
    if (content.length > MAX_TEXT_CHARS) {
      res.status(400).json({ error: `Input is too long. Maximum ${MAX_TEXT_CHARS} characters allowed.` });
      return;
    }
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    res.status(503).json({
      error: 'Server is not configured yet',
      code: 'MISSING_API_KEY',
    });
    return;
  }

  // Step 1: Deterministic local heuristics
  const heuristics = runHeuristics(inputType, content);
  const scanId = `scan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const analyzedTextSnippet =
    content.slice(0, 140) || (inputType === 'screenshot' ? 'Uploaded screenshot' : 'Scan');

  const ai = createGeminiClient(apiKey);
  const reporting = getReportingInfo(country);

  // Optional web grounding for URL/brand verification (gracefully degrades)
  let groundingSources: GroundingSource[] = [];
  let groundingSummary: string | undefined;
  if (useSearchGrounding && (heuristics.extractedUrls.length > 0 || heuristics.impersonatedEntity)) {
    const grounding = await runOptionalSearchGrounding(
      ai,
      heuristics.extractedUrls,
      heuristics.impersonatedEntity,
      inputType
    );
    groundingSources = grounding.sources;
    groundingSummary = grounding.summary;
  }

  const heuristicContext = JSON.stringify(
    {
      deterministicScore: heuristics.score,
      criticalTriggered: heuristics.criticalTriggered,
      extractedUrls: heuristics.extractedUrls,
      impersonatedEntity: heuristics.impersonatedEntity,
      emailHeaderSummary: heuristics.emailHeaderSummary,
      findings: heuristics.findings.map((f) => ({
        category: f.category,
        title: f.title,
        severity: f.severity,
        evidence: f.evidence,
      })),
      webVerificationHint: groundingSummary ?? null,
    },
    null,
    2
  );

  const systemInstruction = `You are ScamShield AI, an expert digital-scam analyst protecting everyday users and families worldwide.
Analyze the submitted ${inputType} content together with the deterministic heuristic findings.
Rules:
1. Write ALL user-facing explanatory text (headline, summary, simpleSummary, simpleAction, redFlags titles/explanations, manipulationTactics explanations, whatToDoNow, whatNotToDo, safeVerificationSteps, suggestedSafeReply, saferAlternativeIfLegit) in ${languageName(language)}.
2. Keep enum fields (verdict, confidence, scamType, manipulationTactics[].tactic, redFlags[].severity) in their exact English schema values.
3. For redFlags[].evidence, quote the EXACT verbatim risky phrase, domain, header line, or visual text from the input so the UI can highlight it accurately.
4. Keep "summary" to 2 crisp, non-technical sentences understandable in 5 seconds.
5. Keep "simpleSummary" and "simpleAction" ultra-simple and reassuring for elderly family members.
6. Tailor advice for user country: ${country} (primary reporting resource: ${reporting.primaryHotline} / ${reporting.portalName}).
7. Be fair and calibrated: genuine messages with no red flags should score low (0-24, "Safe") and have empty or minimal redFlags. Do not cry wolf on clearly legitimate messages.
8. Return strictly valid JSON matching the schema.`;

  const promptText = `Input Type: ${inputType}
User Content:
"""
${content || '[See attached screenshot image]'}
"""

Deterministic Heuristic Findings:
${heuristicContext}

Inspect carefully for social engineering, phishing, fake UPI/payment traps, KYC/bank spoofing, fake job/task scams, delivery scams, investment/crypto scams, email header spoofing, or visual UI/QR spoofing in screenshots.`;

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (inputType === 'screenshot' && imageBase64 && imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: imageMimeType,
        data: imageBase64,
      },
    });
  }
  parts.push({ text: promptText });

  const callGeminiOnce = async (isRetry: boolean): Promise<AiRawAnalysis> => {
    const response = await withTimeout(
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: {
          parts: isRetry
            ? [...parts, { text: 'CRITICAL: Return ONLY strict valid JSON matching the required schema.' }]
            : parts,
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      18_000,
      'Gemini scam analysis'
    );

    const textOut = response.text;
    if (!textOut) {
      throw new Error('Empty response from Gemini');
    }
    const parsed = JSON.parse(extractJsonString(textOut)) as unknown;
    const validated = validateAiPayload(parsed);
    if (!validated) {
      throw new Error('Invalid JSON structure from Gemini');
    }
    return validated;
  };

  try {
    let aiAnalysis: AiRawAnalysis;
    try {
      aiAnalysis = await callGeminiOnce(false);
    } catch {
      // Retry once on invalid JSON or transient glitch
      aiAnalysis = await callGeminiOnce(true);
    }

    const result = mergeHybridAnalysis({
      id: scanId,
      inputType,
      language,
      country,
      analyzedTextSnippet,
      heuristics,
      ai: aiAnalysis,
      groundingSources,
      groundingSummary,
    });

    res.status(200).json(result);
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'AI service temporarily unavailable';
    const fallback = buildHeuristicsFallbackResult({
      id: scanId,
      inputType,
      language,
      country,
      analyzedTextSnippet,
      heuristics,
      warningBanner: `AI deep analysis could not complete (${reason}). Showing transparent local heuristic checks only.`,
    });
    res.status(200).json(fallback);
  }
}
