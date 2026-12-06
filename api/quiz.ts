import { ThinkingLevel, Type, type Schema } from '@google/genai';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { SERVER_CONFIG } from '../src/config/constants.ts';
import { AppError, ValidationError } from '../src/lib/errors.ts';
import { aiQuizRawSchema, quizRequestSchema } from '../src/lib/schemas.ts';
import type { QuizChannel, QuizQuestion } from '../src/types/index.ts';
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

const CHANNELS: readonly QuizChannel[] = [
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
    channel: { type: Type.STRING, enum: [...CHANNELS] },
    sender: { type: Type.STRING },
    subject: { type: Type.STRING, nullable: true },
    message: { type: Type.STRING },
    isScam: { type: Type.BOOLEAN },
    scamType: {
      type: Type.STRING,
      enum: [
        'phishing', 'smishing', 'fake job offer', 'lottery/prize', 'investment/crypto',
        'romance', 'tech support', 'KYC/bank impersonation', 'delivery/parcel',
        'UPI/payment request', 'impersonation of authority', 'loan app', 'other', 'legitimate',
      ],
    },
    explanation: { type: Type.STRING },
    tells: { type: Type.ARRAY, items: { type: Type.STRING } },
    tip: { type: Type.STRING },
  },
  required: ['channel', 'sender', 'message', 'isScam', 'scamType', 'explanation', 'tells', 'tip'],
};

/** Generates a fresh Scam IQ training scenario validated against shared Zod schemas. */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const startedAt = Date.now();
  applySecurityHeaders(res);

  try {
    assertHttpMethod(req, ['POST']);
    assertRateLimit(req);

    const parsedBody = quizRequestSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      throw new ValidationError(parsedBody.error.issues[0]?.message ?? 'Invalid quiz request.');
    }

    const apiKey = requireApiKey();
    const { language, difficulty } = parsedBody.data;
    const shouldBeScam = Math.random() < 0.55;
    const suggestedChannel = CHANNELS[Math.floor(Math.random() * CHANNELS.length)] ?? 'SMS';
    const ai = createGeminiClient(apiKey);

    const systemInstruction = `You design realistic digital-safety training scenarios for ScamShield AI.
Write the message, sender context, explanation, tells, and tip in ${languageName(language)}.
Keep enum fields ("channel", "scamType") in their exact English schema values.
Never use real personal data or live malicious links—use synthetic domains like "hdfc-kyc-fast.xyz" or official domains like "hdfcbank.com" when legitimate.`;

    const prompt = `Generate ONE fresh ${difficulty}-difficulty training scenario.
Target verdict: ${shouldBeScam ? 'SCAM (isScam: true)' : 'LEGITIMATE (isScam: false, scamType: "legitimate")'}
Preferred channel: ${suggestedChannel}
Seed: ${Date.now()}-${Math.floor(Math.random() * 10_000)}
Ensure tells cite exact clues inside the message.`;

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
      SERVER_CONFIG.QUIZ_TIMEOUT_MS,
      'Quiz generation'
    );

    const parsed = aiQuizRawSchema.safeParse(JSON.parse(extractJsonString(response.text ?? '')));
    if (!parsed.success) {
      throw new AppError('UPSTREAM_INVALID', 'Could not generate a valid training scenario.', 502);
    }

    const question: QuizQuestion = {
      id: `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      difficulty,
      channel: parsed.data.channel,
      sender: parsed.data.sender,
      subject: parsed.data.subject ?? undefined,
      message: parsed.data.message,
      isScam: parsed.data.isScam,
      scamType: parsed.data.scamType,
      explanation: parsed.data.explanation,
      tells: parsed.data.tells,
      tip: parsed.data.tip,
    };

    logApiEvent({
      route: '/api/quiz',
      event: 'complete',
      status: 200,
      durationMs: Date.now() - startedAt,
    });
    res.status(200).json(question);
  } catch (err) {
    sendErrorResponse(res, '/api/quiz', err);
  }
}
