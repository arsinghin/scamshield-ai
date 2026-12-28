import { ThinkingLevel, Type, type Schema } from '@google/genai';
import type { ApiRequest, ApiResponse } from './_lib/types.js';
import { LIMITS, SERVER_CONFIG } from '../src/config/constants.js';
import { getReportingInfo } from '../src/lib/countryResources.js';
import { ValidationError } from '../src/lib/errors.js';
import { runHeuristics } from '../src/lib/heuristics.js';
import { sanitizeUserText } from '../src/lib/privacy.js';
import { aiRawAnalysisSchema, scanRequestSchema } from '../src/lib/schemas.js';
import { buildHeuristicsFallbackResult, mergeHybridAnalysis } from '../src/lib/scoring.js';
import type { AiRawAnalysis, GroundingSource, ScanInputType } from '../src/types/index.js';
import {
  createGeminiClient,
  extractJsonString,
  GEMINI_MODEL,
  languageName,
  requireApiKey,
  toSafeAiFallbackReason,
  withTimeout,
} from './_lib/gemini.js';
import {
  applySecurityHeaders,
  assertHttpMethod,
  assertRateLimit,
  logApiEvent,
  sendErrorResponse,
} from './_lib/server.js';

const ANALYSIS_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    riskScore: { type: Type.INTEGER },
    verdict: { type: Type.STRING, enum: ['Safe', 'Suspicious', 'Likely Scam', 'Dangerous'] },
    confidence: { type: Type.STRING, enum: ['low', 'medium', 'high'] },
    scamType: {
      type: Type.STRING,
      enum: [
        'phishing', 'smishing', 'fake job offer', 'lottery/prize', 'investment/crypto',
        'romance', 'tech support', 'KYC/bank impersonation', 'delivery/parcel',
        'UPI/payment request', 'impersonation of authority', 'loan app', 'other',
      ],
    },
    detectedLanguage: { type: Type.STRING },
    headline: { type: Type.STRING },
    summary: { type: Type.STRING },
    simpleSummary: { type: Type.STRING },
    simpleAction: { type: Type.STRING },
    redFlags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          explanation: { type: Type.STRING },
          evidence: { type: Type.STRING },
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
    impersonatedEntity: { type: Type.STRING, nullable: true },
    whatToDoNow: { type: Type.ARRAY, items: { type: Type.STRING } },
    whatNotToDo: { type: Type.ARRAY, items: { type: Type.STRING } },
    safeVerificationSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
    suggestedSafeReply: { type: Type.STRING },
    saferAlternativeIfLegit: { type: Type.STRING },
  },
  required: [
    'riskScore', 'verdict', 'confidence', 'scamType', 'detectedLanguage', 'headline',
    'summary', 'simpleSummary', 'simpleAction', 'redFlags', 'manipulationTactics',
    'whatToDoNow', 'whatNotToDo', 'safeVerificationSteps', 'suggestedSafeReply',
    'saferAlternativeIfLegit',
  ],
};

function extractSafeGroundingHost(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    const host = parsed.hostname.toLowerCase().replace(/\.+$/, '');
    if (!host || host.length > LIMITS.MAX_DOMAIN_CHARS) return null;
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(':')) return null;
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return null;
    return host;
  } catch {
    return null;
  }
}

async function runOptionalSearchGrounding(
  ai: ReturnType<typeof createGeminiClient>,
  urls: string[],
  impersonatedEntity: string | null,
  inputType: ScanInputType
): Promise<{ sources: GroundingSource[]; summary?: string }> {
  const safeHost = urls[0] ? extractSafeGroundingHost(urls[0]) : null;
  const safeEntity = impersonatedEntity ? impersonatedEntity.slice(0, 80).replace(/["\r\n]/g, '') : null;
  if (!safeHost && !safeEntity) return { sources: [] };

  try {
    // Only send the hostname (never full URL paths, tokens, or query strings) to external search.
    const queryPrompt =
      (inputType === 'url' || urls.length > 0) && safeHost
        ? `Check if the domain "${safeHost}" is officially owned by the brand it references or linked to phishing. Reply in 2 concise factual sentences.`
        : `Verify the official customer support domain and scam advisories for "${safeEntity ?? safeHost}". Reply in 2 concise factual sentences.`;

    const response = await withTimeout(
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: queryPrompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      SERVER_CONFIG.GROUNDING_TIMEOUT_MS,
      'Search grounding'
    );

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources: GroundingSource[] = [];
    const seen = new Set<string>();

    for (const chunk of chunks) {
      const uri = chunk.web?.uri;
      if (!uri || seen.has(uri)) continue;
      try {
        const parsed = new URL(uri);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          seen.add(uri);
          sources.push({ title: chunk.web?.title || parsed.hostname, uri });
        }
      } catch {
        // Skip invalid URIs
      }
    }

    return {
      sources: sources.slice(0, LIMITS.MAX_GROUNDING_SOURCES),
      summary: response.text?.trim().slice(0, 450),
    };
  } catch {
    return { sources: [] };
  }
}

/** Hybrid scam analysis endpoint: Zod input validation -> local heuristics -> Gemini JSON -> fused verdict. */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  const startedAt = Date.now();
  applySecurityHeaders(res);

  try {
    assertHttpMethod(req, ['POST']);
    assertRateLimit(req);

    const parsedBody = scanRequestSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      const issue = parsedBody.error.issues[0]?.message ?? 'Invalid scan request payload.';
      throw new ValidationError(issue);
    }

    const apiKey = requireApiKey();
    const { inputType, language, country, useSearchGrounding, imageBase64, imageMimeType } =
      parsedBody.data;
    const content = sanitizeUserText(parsedBody.data.content);

    const heuristics = runHeuristics(inputType, content);
    const scanId = `scan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const analyzedTextSnippet =
      content.slice(0, LIMITS.SNIPPET_LENGTH) ||
      (inputType === 'screenshot' ? 'Uploaded screenshot' : 'Scan');

    const ai = createGeminiClient(apiKey);
    const reporting = getReportingInfo(country);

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

    const systemInstruction = `You are ScamShield AI, a calm fraud investigator helping everyday users spot digital scams.
Analyze the submitted ${inputType} together with the deterministic heuristic findings.
Rules:
1. Write all user-facing explanatory text in ${languageName(language)}.
2. Keep enum fields (verdict, confidence, scamType, manipulationTactics[].tactic, redFlags[].severity) in their exact English schema values.
3. For redFlags[].evidence, quote the exact verbatim risky phrase, URL, or detail from the input.
4. Keep summary to 2 plain sentences understandable in 5 seconds.
5. Keep simpleSummary and simpleAction ultra-simple for elderly readers.
6. Tailor advice for ${country} (primary reporting: ${reporting.primaryHotline} / ${reporting.portalName}).
7. Be calibrated: clearly legitimate messages should score 0-24 ("Safe").
8. Return strictly valid JSON matching the schema.`;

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

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (inputType === 'screenshot' && imageBase64 && imageMimeType) {
      parts.push({ inlineData: { mimeType: imageMimeType, data: imageBase64 } });
    }
    parts.push({
      text: `Input Type: ${inputType}\nUser Content:\n"""\n${content || '[See attached screenshot]'}\n"""\n\nDeterministic Heuristic Findings:\n${heuristicContext}`,
    });

    const invokeGemini = async (isRetry: boolean): Promise<AiRawAnalysis> => {
      const response = await withTimeout(
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: {
            parts: isRetry
              ? [...parts, { text: 'CRITICAL: Return ONLY strict valid JSON matching the schema.' }]
              : parts,
          },
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: ANALYSIS_RESPONSE_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
        SERVER_CONFIG.ANALYZE_TIMEOUT_MS,
        'Gemini scam analysis'
      );

      const rawText = response.text;
      if (!rawText) throw new Error('Empty response from Gemini');
      const parsed = aiRawAnalysisSchema.safeParse(JSON.parse(extractJsonString(rawText)));
      if (!parsed.success) throw new Error('Model JSON did not match schema');
      return parsed.data;
    };

    try {
      let aiAnalysis: AiRawAnalysis;
      try {
        aiAnalysis = await invokeGemini(false);
      } catch {
        aiAnalysis = await invokeGemini(true);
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

      logApiEvent({
        route: '/api/analyze',
        event: 'complete',
        status: 200,
        mode: 'hybrid',
        durationMs: Date.now() - startedAt,
      });
      res.status(200).json(result);
    } catch (aiErr) {
      const reason = toSafeAiFallbackReason(aiErr);
      const fallback = buildHeuristicsFallbackResult({
        id: scanId,
        inputType,
        language,
        country,
        analyzedTextSnippet,
        heuristics,
        warningBanner: `AI deep analysis could not complete (${reason}). Showing local heuristic findings only.`,
      });
      logApiEvent({
        route: '/api/analyze',
        event: 'fallback',
        status: 200,
        mode: 'heuristics_fallback',
        durationMs: Date.now() - startedAt,
      });
      res.status(200).json(fallback);
    }
  } catch (err) {
    sendErrorResponse(res, '/api/analyze', err);
  }
}
