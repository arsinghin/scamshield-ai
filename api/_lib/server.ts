import type { VercelRequest, VercelResponse } from '@vercel/node';
import { SERVER_CONFIG } from '../../src/config/constants.js';
import { AppError, RateLimitError, toSafeApiError } from '../../src/lib/errors.js';

const ipHits = new Map<string, number[]>();

/** Resets in-memory rate-limit counters (exported strictly for deterministic unit tests). */
export function resetRateLimiter(): void {
  ipHits.clear();
}

/** Emits privacy-safe structured JSON telemetry without ever logging user-submitted text or secrets. */
export function logApiEvent(payload: {
  route: string;
  event: string;
  status?: number;
  code?: string;
  durationMs?: number;
  mode?: string;
}): void {
  if (process.env.NODE_ENV === 'test') return;
  const line = JSON.stringify({ ts: new Date().toISOString(), ...payload });
  if (payload.status && payload.status >= 500) {
    process.stderr.write(`${line}\n`);
  } else {
    process.stdout.write(`${line}\n`);
  }
}

/** Applies hardened non-cacheable security headers to every JSON API response. */
export function applySecurityHeaders(res: VercelResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

/** Enforces a best-effort sliding-window per-IP rate limit and throws RateLimitError when exceeded. */
export function assertRateLimit(req: VercelRequest): void {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0]?.trim()
      : Array.isArray(forwarded)
        ? forwarded[0]
        : req.socket?.remoteAddress;
  const ip = rawIp || 'unknown';

  const now = Date.now();
  const timestamps = (ipHits.get(ip) ?? []).filter(
    (t) => now - t < SERVER_CONFIG.RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= SERVER_CONFIG.RATE_LIMIT_MAX_REQUESTS) {
    ipHits.set(ip, timestamps);
    throw new RateLimitError();
  }
  timestamps.push(now);
  ipHits.set(ip, timestamps);

  if (ipHits.size > SERVER_CONFIG.RATE_LIMIT_PRUNE_THRESHOLD) {
    for (const [k, list] of ipHits.entries()) {
      if (list.every((t) => now - t >= SERVER_CONFIG.RATE_LIMIT_WINDOW_MS)) {
        ipHits.delete(k);
      }
    }
  }
}

/** Rejects disallowed HTTP methods with a consistent 405 JSON error payload. */
export function assertHttpMethod(req: VercelRequest, allowed: readonly string[]): void {
  if (!req.method || !allowed.includes(req.method)) {
    throw new AppError('METHOD_NOT_ALLOWED', `Method not allowed. Use ${allowed.join(' or ')}.`, 405);
  }
}

/** Sends a standardized `{ error: { code, message } }` JSON response without leaking stack traces. */
export function sendErrorResponse(res: VercelResponse, route: string, err: unknown): void {
  const { status, body } = toSafeApiError(err);
  logApiEvent({ route, event: 'error', status, code: body.error.code });
  res.status(status).json(body);
}
