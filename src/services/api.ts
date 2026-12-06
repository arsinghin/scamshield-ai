import type {
  QuizQuestion,
  QuizRequestPayload,
  RecoveryPlanResponse,
  RecoveryRequestPayload,
  ScanAnalysisResult,
  ScanRequestPayload,
} from '../../shared/types.ts';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface HealthResponse {
  ok: boolean;
  configured: boolean;
  timestamp: string;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ApiError(
      res.ok ? 'Unexpected response format from server.' : `Server error (${res.status}).`,
      res.status
    );
  }
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : `Request failed (${res.status})`,
      res.status,
      typeof data.code === 'string' ? data.code : undefined
    );
  }
  return data as unknown as T;
}

export async function checkBackendHealth(): Promise<HealthResponse> {
  const res = await fetch('/api/health', { method: 'GET' });
  return parseJsonResponse<HealthResponse>(res);
}

export async function analyzeContent(payload: ScanRequestPayload): Promise<ScanAnalysisResult> {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<ScanAnalysisResult>(res);
}

export async function generateRecoveryPlan(
  payload: RecoveryRequestPayload
): Promise<RecoveryPlanResponse> {
  const res = await fetch('/api/recovery', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<RecoveryPlanResponse>(res);
}

export async function fetchQuizQuestion(payload: QuizRequestPayload): Promise<QuizQuestion> {
  const res = await fetch('/api/quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<QuizQuestion>(res);
}
