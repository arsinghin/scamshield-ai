import { ThinkingLevel, Type, type Schema } from '@google/genai';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { SERVER_CONFIG } from '../src/config/constants.ts';
import { COUNTRY_RESOURCES, getReportingInfo } from '../src/lib/countryResources.ts';
import { ValidationError } from '../src/lib/errors.ts';
import { sanitizeUserText } from '../src/lib/privacy.ts';
import { aiRecoveryRawSchema, recoveryRequestSchema } from '../src/lib/schemas.ts';
import type {
  CountryCode,
  RecoveryActionStep,
  RecoveryIncidentType,
  RecoveryPlanResponse,
} from '../src/types/index.ts';
import {
  createGeminiClient,
  extractJsonString,
  GEMINI_MODEL,
  languageName,
  requireApiKey,
  withTimeout,
} from './_lib/gemini.ts';
import {
  applySecurityHeaders,
  assertHttpMethod,
  assertRateLimit,
  logApiEvent,
  sendErrorResponse,
} from './_lib/server.ts';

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
    evidenceChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['urgencyLevel', 'headline', 'reassurance', 'steps', 'evidenceChecklist'],
};

function buildDeterministicFallback(
  incidents: RecoveryIncidentType[],
  country: CountryCode,
  warningBanner?: string
): RecoveryPlanResponse {
  const bundle = COUNTRY_RESOURCES[country] ?? COUNTRY_RESOURCES.IN;
  const steps: RecoveryActionStep[] = [];
  const isCritical =
    incidents.includes('sent_money') ||
    incidents.includes('shared_otp') ||
    incidents.includes('installed_app');

  if (incidents.includes('sent_money') || incidents.includes('shared_otp')) {
    steps.push(
      {
        id: 'rec-bank-freeze',
        priority: 'immediate',
        title: 'Freeze bank cards, UPI, and net banking immediately',
        detail: bundle.bankActionTip,
        timeframeLabel: 'Right now (0–5 min)',
      },
      {
        id: 'rec-helpline',
        priority: 'immediate',
        title: `Call ${bundle.primaryHotline} (${bundle.hotlineLabel})`,
        detail: bundle.instructions,
        timeframeLabel: 'Right now (0–15 min)',
      }
    );
  }

  if (incidents.includes('installed_app')) {
    steps.push({
      id: 'rec-airplane',
      priority: 'immediate',
      title: 'Enable Airplane Mode and uninstall the unknown app',
      detail:
        'Cut Wi-Fi and mobile data immediately so attackers lose screen control and SMS OTP access. Uninstall the APK or remote-access tool (AnyDesk/TeamViewer), then restart.',
      timeframeLabel: 'Right now (0–5 min)',
    });
  }

  if (incidents.includes('entered_password') || incidents.includes('shared_otp')) {
    steps.push({
      id: 'rec-passwords',
      priority: 'first_hour',
      title: 'Change compromised passwords and sign out of all sessions',
      detail:
        'From a different clean device, update passwords on the affected account and any site sharing that password, then enable app-based 2FA.',
      timeframeLabel: 'Within 30 minutes',
    });
  }

  if (incidents.includes('clicked_link')) {
    steps.push({
      id: 'rec-browser',
      priority: 'first_hour',
      title: 'Close the page, clear site data, and check recent downloads',
      detail:
        'Opening a link alone rarely compromises an updated device. Close the tab, clear browser site data, and confirm no file was downloaded.',
      timeframeLabel: 'Within 15 minutes',
    });
  }

  if (incidents.includes('shared_documents')) {
    steps.push({
      id: 'rec-id',
      priority: 'first_hour',
      title: 'Lock biometric/ID usage and watch credit alerts',
      detail:
        country === 'IN'
          ? 'Lock Aadhaar biometrics via mAadhaar or myaadhaar.uidai.gov.in and monitor CIBIL inquiries.'
          : 'Place a free fraud alert or credit freeze with major credit bureaus.',
      timeframeLabel: 'Within 1 hour',
    });
  }

  steps.push({
    id: 'rec-report',
    priority: 'evidence_report',
    title: `File an official report at ${bundle.portalName}`,
    detail: `Attach UTR/transaction IDs, sender handles, URLs, and full screenshots at ${bundle.portalUrl}. Keep your acknowledgment number for your bank.`,
    timeframeLabel: 'Within 1–2 hours',
  });

  return {
    urgencyLevel: isCritical ? 'critical' : incidents.includes('entered_password') ? 'high' : 'moderate',
    headline: isCritical
      ? 'Act right now — fast containment in the first 30 minutes maximizes recovery chances.'
      : 'Stay calm and work through these containment steps in order.',
    reassurance:
      'Scammers engineer panic to bypass judgment. Focus on securing your accounts one step at a time.',
    steps,
    evidenceChecklist: [
      'Full screenshots of chats, SMS, email headers, and sender IDs',
      'Transaction UTR / reference ID, bank debit alert, and exact timestamp',
      'Exact scam URL, UPI handle, or beneficiary account details',
      'Name of any app or file you were instructed to install',
    ],
    reportingInfo: getReportingInfo(country),
    mode: 'fallback',
    warningBanner,
  };
}

/** Emergency Recovery Wizard endpoint generating country-aware, time-prioritized containment plans. */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const startedAt = Date.now();
  applySecurityHeaders(res);

  try {
    assertHttpMethod(req, ['POST']);
    assertRateLimit(req);

    const parsedBody = recoveryRequestSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      throw new ValidationError(
        parsedBody.error.issues[0]?.message ?? 'Invalid recovery request payload.'
      );
    }

    const apiKey = requireApiKey();
    const { incidents, country, language, timeframe } = parsedBody.data;
    const context = sanitizeUserText(parsedBody.data.context ?? '');
    const bundle = COUNTRY_RESOURCES[country] ?? COUNTRY_RESOURCES.IN;
    const ai = createGeminiClient(apiKey);

    const systemInstruction = `You are a calm cyber-incident response specialist.
Generate a time-prioritized emergency recovery checklist in ${languageName(language)} for a user in ${bundle.countryName}.
Prioritize containment first (freezing cards/UPI, disconnecting compromised devices, calling ${bundle.primaryHotline}), then account hardening, then official reporting (${bundle.portalName} at ${bundle.portalUrl}).
Be calm, non-blaming, and concrete. Return strict JSON matching the schema.`;

    const prompt = `Selected incidents: ${incidents.join(', ')}
Time elapsed: ${timeframe}
Country: ${bundle.countryName} (${country})
Primary helpline: ${bundle.primaryHotline} (${bundle.hotlineLabel})
Primary portal: ${bundle.portalName} (${bundle.portalUrl})
Optional context: ${context || 'None provided'}
Create 5 to 7 prioritized steps across immediate, first_hour, and evidence_report, plus a 4-item evidenceChecklist.`;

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
        SERVER_CONFIG.RECOVERY_TIMEOUT_MS,
        'Emergency recovery plan'
      );

      const parsed = aiRecoveryRawSchema.safeParse(
        JSON.parse(extractJsonString(response.text ?? ''))
      );
      if (!parsed.success) throw new Error('Model recovery JSON failed validation');

      const result: RecoveryPlanResponse = {
        ...parsed.data,
        reportingInfo: getReportingInfo(country),
        mode: 'ai',
      };

      logApiEvent({
        route: '/api/recovery',
        event: 'complete',
        status: 200,
        mode: 'ai',
        durationMs: Date.now() - startedAt,
      });
      res.status(200).json(result);
    } catch (aiErr) {
      const reason = aiErr instanceof Error ? aiErr.message : 'AI service unavailable';
      logApiEvent({
        route: '/api/recovery',
        event: 'fallback',
        status: 200,
        mode: 'fallback',
        durationMs: Date.now() - startedAt,
      });
      res
        .status(200)
        .json(
          buildDeterministicFallback(
            incidents,
            country,
            `Live AI customization unavailable (${reason}). Showing verified standard emergency steps.`
          )
        );
    }
  } catch (err) {
    sendErrorResponse(res, '/api/recovery', err);
  }
}
