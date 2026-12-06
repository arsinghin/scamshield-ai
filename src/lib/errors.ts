/**
 * Centralized typed error hierarchy ensuring consistent, safe error propagation
 * without exposing stack traces or internal infrastructure details to end users.
 */

export class AppError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 500) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
  }
}

/** Raised when client or server input fails Zod runtime validation. */
export class ValidationError extends AppError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message, 400);
    this.name = 'ValidationError';
  }
}

/** Raised when an API endpoint rejects a request due to per-IP rate limits. */
export class RateLimitError extends AppError {
  constructor(message = 'Too many requests. Please wait a minute and try again.') {
    super('RATE_LIMITED', message, 429);
    this.name = 'RateLimitError';
  }
}

/** Raised when the server lacks required runtime configuration such as GEMINI_API_KEY. */
export class ConfigurationError extends AppError {
  constructor(message = 'Server is not configured yet') {
    super('MISSING_API_KEY', message, 503);
    this.name = 'ConfigurationError';
  }
}

/** Raised by the browser API client when an HTTP call returns a structured API error. */
export class ApiRequestError extends AppError {
  constructor(code: string, message: string, status: number) {
    super(code, message, status);
    this.name = 'ApiRequestError';
  }
}

/** Safely converts any thrown value into a standardized API error body without leaking internals. */
export function toSafeApiError(err: unknown): { status: number; body: { error: { code: string; message: string } } } {
  if (err instanceof AppError) {
    return {
      status: err.status,
      body: { error: { code: err.code, message: err.message } },
    };
  }
  return {
    status: 500,
    body: {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected server error occurred. Please try again.',
      },
    },
  };
}
