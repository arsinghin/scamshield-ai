import { ThinkingLevel, Type, type Schema } from '@google/genai';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { COUNTRY_RESOURCES, getReportingInfo } from '../shared/countryResources.ts';
import type {
  CountryCode,
  LanguageCode,
  RecoveryActionStep,
  RecoveryIncidentType,
  RecoveryPlanResponse,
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

const VALID_INCIDENTS = new Set<RecoveryIncidentType>([
  'clicked_link',
  'entered_password',
  'shared_otp',
  'sent_money',
  'installed_app',
  'shared_documents',
]);
const VALID_COUNTRIES = new Set<CountryCode>(['IN', 'US', 'UK', 'GLOBAL']);
const VALID_LANGUAGES = new Set<LanguageCode>(['en', 'hi', 'te']);

const RECOVERY_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    urgencyLevel: { type: Type.STRING, enum: ['critical', 'high', 'moderate'] },
    headline: { type: Type.STRING },
    reassurance: { type: Type.STRING },
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ['immediate', 'first_hour', 'evidence_report'] },
          title: { type: Type.STRING },
          detail: { type: Type.STRING },
          timeframeLabel: { type: Type.STRING },
        },
        required: ['id', 'priority', 'title', 'detail', 'timeframeLabel'],
      },
    },
    evidenceChecklist: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['urgencyLevel', 'headline', 'reassurance', 'steps', 'evidenceChecklist'],
};

function buildDeterministicRecoveryFallback(
  incidents: RecoveryIncidentType[],
  country: CountryCode,
  warningBanner?: string
): RecoveryPlanResponse {
  const bundle = COUNTRY_RESOURCES[country] ?? COUNTRY_RESOURCES.IN;
  const reportingInfo = getReportingInfo(country);
  const steps: RecoveryActionStep[] = [];

  const isCritical =
    incidents.includes('sent_money') ||
    incidents.includes('shared_otp') ||
    incidents.includes('installed_app');

  if (incidents.includes('sent_money') || incidents.includes('shared_otp')) {
    steps.push({
      id: 'rec-bank-freeze',
      priority: 'immediate',
      title: 'Freeze bank cards, UPI, and net banking immediately',
      detail: bundle.bankActionTip,
      timeframeLabel: 'Right now (0–5 min)',
    });
    steps.push({
      id: 'rec-helpline',
      priority: 'immediate',
      title: `Call ${bundle.primaryHotline} (${bundle.hotlineLabel})`,
      detail: bundle.instructions,
      timeframeLabel: 'Right now (0–15 min)',
    });
  }

  if (incidents.includes('installed_app')) {
    steps.push({
      id: 'rec-airplane',
      priority: 'immediate',
      title: 'Turn on Airplane Mode & uninstall the unknown app',
      detail:
        'Disconnect Wi-Fi and mobile data immediately so attackers cannot control your screen or read incoming OTP SMS messages. Uninstall the suspicious APK or remote-access tool (AnyDesk/TeamViewer/QuickSupport), then reboot.',
      timeframeLabel: 'Right now (0–5 min)',
    });
  }

  if (incidents.includes('entered_password') || incidents.includes('shared_otp')) {
    steps.push({
      id: 'rec-passwords',
      priority: 'first_hour',
      title: 'Change compromised passwords & revoke active sessions',
      detail:
        'Using a DIFFERENT clean device, change the password on the affected account and any other site where you reused it. Sign out of all active sessions and enable app-based 2FA.',
      timeframeLabel: 'Within 30 minutes',
    });
  }

  if (incidents.includes('clicked_link')) {
    steps.push({
      id: 'rec-clear-browser',
      priority: 'first_hour',
      title: 'Close the page, clear browser data, and check downloads',
      detail:
        'Simply clicking a link without entering details or installing a file rarely compromises a modern updated phone. Close the tab, clear site data, and verify nothing was downloaded.',
      timeframeLabel: 'Within 15 minutes',
    });
  }

  if (incidents.includes('shared_documents')) {
    steps.push({
      id: 'rec-id-protect',
      priority: 'first_hour',
      title: 'Lock biometric/identity usage and monitor credit reports',
      detail:
        country === 'IN'
          ? 'Lock your Aadhaar biometrics via the official mAadhaar app or myaadhaar.uidai.gov.in and monitor your CIBIL/credit inquiry alerts.'
          : 'Place a fraud alert or credit freeze with major credit bureaus and monitor for unauthorized account openings.',
      timeframeLabel: 'Within 1 hour',
    });
  }

  steps.push({
    id: 'rec-official-report',
    priority: 'evidence_report',
    title: `Submit an official complaint at ${bundle.portalName}`,
    detail: `Attach transaction UTR/reference IDs, phone numbers, URLs, and full screenshots at ${bundle.portalUrl}. Keep the complaint acknowledgment number for your bank.`,
    timeframeLabel: 'Within 1–2 hours',
  });

  return {
    urgencyLevel: isCritical ? 'critical' : incidents.includes('entered_password') ? 'high' : 'moderate',
    headline: isCritical
      ? 'Act immediately — fast action in the first 30 minutes greatly improves fund and account recovery.'
      : 'Stay calm and follow these prioritized containment steps in order.',
    reassurance:
      'Scammers use sophisticated psychological pressure; this happens to millions of smart people every year. Focus on securing accounts step by step right now.',
    steps,
    evidenceChecklist: [
      'Screenshots of the full chat, SMS, email headers, and sender phone number/ID',
      'Transaction ID / UTR number, bank statement debit line, and exact timestamp',
      'Exact scam URL, UPI handle, or beneficiary bank account number',
      'Name of any app or file you were told to install',
    ],
    reportingInfo,
    mode: 'fallback',
    warningBanner,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  applySecurityHeaders(res);

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  if (!checkRateLimit(req)) {
    res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const rawIncidents = Array.isArray(body.incidents) ? body.incidents : [];
  const incidents = rawIncidents.filter(
    (item): item is RecoveryIncidentType =>
      typeof item === 'string' && VALID_INCIDENTS.has(item as RecoveryIncidentType)
  );

  if (incidents.length === 0) {
    res.status(400).json({ error: 'Select at least one incident type to build your recovery plan.' });
    return;
  }

  const country: CountryCode = VALID_COUNTRIES.has(body.country as CountryCode)
    ? (body.country as CountryCode)
    : 'IN';
  const language: LanguageCode = VALID_LANGUAGES.has(body.language as LanguageCode)
    ? (body.language as LanguageCode)
    : 'en';
  const timeframe = typeof body.timeframe === 'string' ? body.timeframe.slice(0, 40) : 'just_now';
  const context = typeof body.context === 'string' ? body.context.trim().slice(0, 500) : '';

  const apiKey = getApiKey();
  if (!apiKey) {
    res.status(503).json({
      error: 'Server is not configured yet',
      code: 'MISSING_API_KEY',
    });
    return;
  }

  const bundle = COUNTRY_RESOURCES[country] ?? COUNTRY_RESOURCES.IN;
  const reportingInfo = getReportingInfo(country);
  const ai = createGeminiClient(apiKey);

  const systemInstruction = `You are a calm, authoritative cyber-incident response specialist.
Generate a time-prioritized, concrete emergency recovery checklist in ${languageName(language)} for a victim in ${bundle.countryName}.
Always prioritize damage containment first (freezing cards/UPI, disconnecting compromised devices, calling ${bundle.primaryHotline}), then account hardening (passwords/2FA from a clean device), then evidence preservation and official reporting (${bundle.portalName} at ${bundle.portalUrl}).
Be calm, empathetic, non-blaming, and super actionable. Return strict JSON matching the schema.`;

  const prompt = `Selected incidents: ${incidents.join(', ')}
Time elapsed: ${timeframe}
User's country: ${bundle.countryName} (${country})
Primary helpline: ${bundle.primaryHotline} (${bundle.hotlineLabel})
Primary portal: ${bundle.portalName} (${bundle.portalUrl})
Optional context from user: ${context || 'None provided'}

Create 5 to 7 prioritized steps grouped across immediate, first_hour, and evidence_report, plus a 4-item evidenceChecklist.`;

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: RECOVERY_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      16_000,
      'Emergency recovery plan'
    );

    const parsed = JSON.parse(extractJsonString(response.text ?? '')) as Partial<RecoveryPlanResponse>;
    if (!parsed || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
      throw new Error('Malformed recovery plan JSON');
    }

    const result: RecoveryPlanResponse = {
      urgencyLevel:
        parsed.urgencyLevel === 'critical' ||
        parsed.urgencyLevel === 'high' ||
        parsed.urgencyLevel === 'moderate'
          ? parsed.urgencyLevel
          : 'high',
      headline: String(parsed.headline ?? 'Follow these prioritized recovery steps immediately.'),
      reassurance: String(
        parsed.reassurance ?? 'Stay calm—quick action right now helps protect your money and accounts.'
      ),
      steps: parsed.steps.slice(0, 8).map((s, idx) => ({
        id: String(s.id || `step-${idx + 1}`),
        priority:
          s.priority === 'immediate' || s.priority === 'first_hour' || s.priority === 'evidence_report'
            ? s.priority
            : 'immediate',
        title: String(s.title ?? 'Take protective action'),
        detail: String(s.detail ?? ''),
        timeframeLabel: String(s.timeframeLabel ?? 'As soon as possible'),
      })),
      evidenceChecklist: Array.isArray(parsed.evidenceChecklist)
        ? parsed.evidenceChecklist.filter((e): e is string => typeof e === 'string').slice(0, 6)
        : [],
      reportingInfo,
      mode: 'ai',
    };

    res.status(200).json(result);
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'AI service unavailable';
    res
      .status(200)
      .json(
        buildDeterministicRecoveryFallback(
          incidents,
          country,
          `Live AI customization unavailable (${reason}). Showing verified standard emergency response steps.`
        )
      );
  }
}
