import { GoogleGenAI } from '@google/genai';
import { SERVER_CONFIG } from '../../src/config/constants.js';
import { ConfigurationError } from '../../src/lib/errors.js';

export const GEMINI_MODEL = SERVER_CONFIG.GEMINI_MODEL;

/** Reads GEMINI_API_KEY strictly from server environment variables, rejecting placeholder values. */
export function getApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'your_key_here' || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

/** Returns the configured Gemini API key or throws a typed 503 ConfigurationError. */
export function requireApiKey(): string {
  const key = getApiKey();
  if (!key) throw new ConfigurationError();
  return key;
}

/** Instantiates the server-side GoogleGenAI client. */
export function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({ apiKey });
}

/** Races an asynchronous operation against a strict timeout so Vercel functions never hang. */
export async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${ms}ms`));
    }, ms);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** Strips accidental Markdown code fences from structured JSON output before parsing. */
export function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

/** Maps language codes into explicit prompt instructions for Gemini responses. */
export function languageName(code: string): string {
  if (code === 'hi') return 'Hindi (हिन्दी)';
  if (code === 'te') return 'Telugu (తెలుగు)';
  return 'English';
}

/** Converts internal AI failures into generic, non-sensitive user-facing reason strings. */
export function toSafeAiFallbackReason(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes('timed out')) return 'request timed out';
    if (msg.includes('quota') || msg.includes('rate limit') || msg.includes('429')) {
      return 'service temporarily busy';
    }
    if (msg.includes('json') || msg.includes('schema') || msg.includes('empty response')) {
      return 'unexpected response format';
    }
  }
  return 'AI service temporarily unavailable';
}
