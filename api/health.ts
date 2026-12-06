import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getApiKey } from './_lib/gemini.js';
import { applySecurityHeaders, assertHttpMethod, sendErrorResponse } from './_lib/server.js';

/** Health-check endpoint allowing deployment verification and footer status display. */
export default function handler(req: VercelRequest, res: VercelResponse): void {
  applySecurityHeaders(res);
  try {
    assertHttpMethod(req, ['GET', 'HEAD']);
    res.status(200).json({
      ok: true,
      configured: Boolean(getApiKey()),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    sendErrorResponse(res, '/api/health', err);
  }
}
