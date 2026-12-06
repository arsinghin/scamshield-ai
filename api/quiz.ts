import { ThinkingLevel, Type, type Schema } from '@google/genai';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { LanguageCode, QuizQuestion, ScamType } from '../shared/types.ts';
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

const VALID_LANGUAGES = new Set<LanguageCode>(['en', 'hi', 'te']);
const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);

const CHANNELS: QuizQuestion['channel'][] = [
  'SMS',
  'WhatsApp',
  'Email',
  'UPI / Payment',
  'Job Message',
  'Delivery Notice',
];

const QUIZ_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    channel: {
      type: Type.STRING,
      enum: ['SMS', 'WhatsApp', 'Email', 'UPI / Payment', 'Job Message', 'Delivery Notice'],
    },
    sender: { type: Type.STRING, description: 'Realistic sender ID, phone mask, or email address.' },
    subject: { type: Type.STRING, nullable: true, description: 'Optional email subject line.' },
    message: { type: Type.STRING, description: 'Realistic message body (2-5 sentences).' },
    isScam: { type: Type.BOOLEAN },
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
        'legitimate',
      ],
    },
    explanation: { type: Type.STRING, description: 'Clear 2-sentence explanation of why this is a scam or legitimate.' },
    tells: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 4 concrete clues or verification signals from the message.',
    },
    tip: { type: Type.STRING, description: 'One memorable security rule to remember.' },
  },
  required: ['channel', 'sender', 'message', 'isScam', 'scamType', 'explanation', 'tells', 'tip'],
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  applySecurityHeaders(res);

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  if (!checkRateLimit(req)) {
    res.status(429).json({ error: 'Too many requests. Please pause briefly.' });
    return;
  }

  const apiKey = getApiKey();
  if (!apiKey) {
    res.status(503).json({
      error: 'Server is not configured yet',
      code: 'MISSING_API_KEY',
    });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const language: LanguageCode = VALID_LANGUAGES.has(body.language as LanguageCode)
    ? (body.language as LanguageCode)
    : 'en';
  const difficulty = VALID_DIFFICULTIES.has(String(body.difficulty))
    ? (body.difficulty as 'easy' | 'medium' | 'hard')
    : 'medium';

  const shouldBeScam = Math.random() < 0.55;
  const suggestedChannel = CHANNELS[Math.floor(Math.random() * CHANNELS.length)];
  const ai = createGeminiClient(apiKey);

  const systemInstruction = `You design realistic digital-safety training scenarios for ScamShield AI's Scam IQ quiz.
Write the message, sender context, explanation, tells, and tip in ${languageName(language)}.
Keep enum fields ("channel", "scamType") in their exact English schema values.
Never include real personal data or live malicious URLs—use clearly synthetic domains like "hdfc-kyc-fast.xyz" or official-looking safe domains like "hdfcbank.com" (when legitimate).
Make legitimate examples genuinely realistic (e.g., official bank alert saying "never share OTP, login directly via app", genuine courier delivery notification with no link/fee, legitimate calendar/receipt notification) so the user truly learns to distinguish safe vs scam!`;

  const prompt = `Generate ONE fresh, realistic ${difficulty}-difficulty training scenario.
Target verdict: ${shouldBeScam ? 'SCAM (isScam: true)' : 'LEGITIMATE (isScam: false, scamType: "legitimate")'}
Preferred channel: ${suggestedChannel}
Random seed: ${Date.now()}-${Math.floor(Math.random() * 10000)}
Ensure the clues ("tells") directly reference exact details inside the message.`;

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: QUIZ_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      15_000,
      'Quiz generation'
    );

    const parsed = JSON.parse(extractJsonString(response.text ?? '')) as Partial<QuizQuestion>;
    if (!parsed || typeof parsed.message !== 'string' || typeof parsed.isScam !== 'boolean') {
      throw new Error('Malformed quiz JSON');
    }

    const question: QuizQuestion = {
      id: `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      channel: CHANNELS.includes(parsed.channel as QuizQuestion['channel'])
        ? (parsed.channel as QuizQuestion['channel'])
        : suggestedChannel,
      sender: String(parsed.sender ?? 'Unknown Sender').slice(0, 120),
      subject: typeof parsed.subject === 'string' && parsed.subject.trim() ? parsed.subject.slice(0, 140) : undefined,
      message: parsed.message.slice(0, 900),
      isScam: parsed.isScam,
      scamType: (parsed.scamType as ScamType | 'legitimate') ?? (parsed.isScam ? 'phishing' : 'legitimate'),
      difficulty,
      explanation: String(parsed.explanation ?? '').slice(0, 500),
      tells: Array.isArray(parsed.tells)
        ? parsed.tells.filter((t): t is string => typeof t === 'string').slice(0, 5)
        : [],
      tip: String(parsed.tip ?? 'Always verify through official apps rather than message links.').slice(0, 240),
    };

    res.status(200).json(question);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate training question right now.';
    res.status(502).json({ error: message });
  }
}
