import type { ApiRequest, ApiResponse } from './types.js';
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
export function applySecurityHeaders(res: ApiResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;
const IPV6_REGEX = /^[0-9a-fA-F:]{2,45}$/;

function parseValidIp(candidate: string | undefined): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim().slice(0, 64);
  if (!trimmed) return null;
  if (IPV4_REGEX.test(trimmed)) {
    return trimmed.split('.').every((octet) => Number(octet) <= 255) ? trimmed : null;
  }
  if (IPV6_REGEX.test(trimmed) && trimmed.includes(':')) {
    return trimmed.toLowerCase();
  }
  return null;
}

function getHeaderString(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value[value.length - 1];
  return undefined;
}

function extractClientIp(req: ApiRequest): string {
  // Prefer edge-injected headers over client-supplied leftmost X-Forwarded-For values.
  const vercelIp = parseValidIp(getHeaderString(req.headers['x-vercel-forwarded-for'])?.split(',')[0]);
  if (vercelIp) return vercelIp;

  const realIp = parseValidIp(getHeaderString(req.headers['x-real-ip']));
  if (realIp) return realIp;

  const forwardedRaw = getHeaderString(req.headers['x-forwarded-for']);
  if (forwardedRaw) {
    const hops = forwardedRaw.split(',');
    const rightmost = parseValidIp(hops[hops.length - 1]);
    if (rightmost) return rightmost;
  }

  return parseValidIp(req.socket?.remoteAddress) ?? 'unknown';
}

function pruneRateLimitStore(now: number): void {
  if (ipHits.size > SERVER_CONFIG.RATE_LIMIT_PRUNE_THRESHOLD) {
    for (const [k, list] of ipHits.entries()) {
      if (list.every((t) => now - t >= SERVER_CONFIG.RATE_LIMIT_WINDOW_MS)) {
        ipHits.delete(k);
      }
    }
  }
  while (ipHits.size >= SERVER_CONFIG.RATE_LIMIT_MAX_KEYS) {
    const oldestKey = ipHits.keys().next().value;
    if (oldestKey === undefined) break;
    ipHits.delete(oldestKey);
  }
}

/** Enforces a bounded sliding-window per-IP rate limit and throws RateLimitError when exceeded. */
export function assertRateLimit(req: ApiRequest): void {
  const ip = extractClientIp(req);
  const now = Date.now();
  const existing = ipHits.get(ip);
  const timestamps = (existing ?? []).filter((t) => now - t < SERVER_CONFIG.RATE_LIMIT_WINDOW_MS);

  if (timestamps.length >= SERVER_CONFIG.RATE_LIMIT_MAX_REQUESTS) {
    ipHits.delete(ip);
    ipHits.set(ip, timestamps);
    throw new RateLimitError();
  }

  if (existing === undefined) {
    pruneRateLimitStore(now);
  } else {
    ipHits.delete(ip);
  }
  timestamps.push(now);
  ipHits.set(ip, timestamps);
}

/** Rejects disallowed HTTP methods with a consistent 405 JSON error payload. */
export function assertHttpMethod(req: ApiRequest, allowed: readonly string[]): void {
  if (!req.method || !allowed.includes(req.method)) {
    throw new AppError('METHOD_NOT_ALLOWED', `Method not allowed. Use ${allowed.join(' or ')}.`, 405);
  }
}

/** Sends a standardized `{ error: { code, message } }` JSON response without leaking stack traces. */
export function sendErrorResponse(res: ApiResponse, route: string, err: unknown): void {
  const { status, body } = toSafeApiError(err);
  logApiEvent({ route, event: 'error', status, code: body.error.code });
  res.status(status).json(body);
}
