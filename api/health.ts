import type { ApiRequest, ApiResponse } from './_lib/types.js';
import { getApiKey } from './_lib/gemini.js';
import { applySecurityHeaders, assertHttpMethod, sendErrorResponse } from './_lib/server.js';

/** Health-check endpoint allowing deployment verification and footer status display. */
export default function handler(req: ApiRequest, res: ApiResponse): void {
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
