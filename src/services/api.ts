import type { z } from 'zod';
import { ApiRequestError } from '@/lib/errors.ts';
import {
  apiErrorPayloadSchema,
  healthResponseSchema,
  quizQuestionSchema,
  recoveryPlanResponseSchema,
  scanAnalysisResultSchema,
} from '@/lib/schemas.ts';
import type {
  HealthResponse,
  QuizQuestion,
  QuizRequestPayload,
  RecoveryPlanResponse,
  RecoveryRequestPayload,
  ScanAnalysisResult,
  ScanRequestPayload,
} from '@/types/index.ts';

async function fetchAndValidate<T>(
  input: string,
  init: RequestInit,
  schema: z.ZodType<T>
): Promise<T> {
  const res = await fetch(input, init);
  const contentType = res.headers.get('content-type') ?? '';

  if (!contentType.includes('application/json')) {
    throw new ApiRequestError(
      'INVALID_CONTENT_TYPE',
      res.ok ? 'Unexpected non-JSON response from server.' : `Server error (${res.status}).`,
      res.status
    );
  }

  const raw: unknown = await res.json();

  if (!res.ok) {
    const parsedErr = apiErrorPayloadSchema.safeParse(raw);
    if (parsedErr.success) {
      throw new ApiRequestError(
        parsedErr.data.error.code,
        parsedErr.data.error.message,
        res.status
      );
    }
    throw new ApiRequestError('REQUEST_FAILED', `Request failed (${res.status}).`, res.status);
  }

  const parsedData = schema.safeParse(raw);
  if (!parsedData.success) {
    throw new ApiRequestError(
      'RESPONSE_SCHEMA_ERROR',
      'Server returned data that did not match the expected format.',
      502
    );
  }

  return parsedData.data;
}

/** Verifies backend reachability and whether GEMINI_API_KEY is configured server-side. */
export function checkBackendHealth(): Promise<HealthResponse> {
  return fetchAndValidate('/api/health', { method: 'GET' }, healthResponseSchema);
}

/** Sends a sanitized message, URL, email, or resized screenshot to `/api/analyze`. */
export function analyzeContent(payload: ScanRequestPayload): Promise<ScanAnalysisResult> {
  return fetchAndValidate(
    '/api/analyze',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    scanAnalysisResultSchema
  );
}

/** Requests a country-specific, time-prioritized recovery plan from `/api/recovery`. */
export function generateRecoveryPlan(
  payload: RecoveryRequestPayload
): Promise<RecoveryPlanResponse> {
  return fetchAndValidate(
    '/api/recovery',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    recoveryPlanResponseSchema
  );
}

/** Requests a dynamically generated Scam IQ challenge from `/api/quiz`. */
export function fetchQuizQuestion(payload: QuizRequestPayload): Promise<QuizQuestion> {
  return fetchAndValidate(
    '/api/quiz',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    quizQuestionSchema
  );
}
