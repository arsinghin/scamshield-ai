import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applySecurityHeaders, getApiKey } from './_lib/gemini.ts';

export default function handler(req: VercelRequest, res: VercelResponse): void {
  applySecurityHeaders(res);

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ error: 'Method not allowed. Use GET.' });
    return;
  }

  res.status(200).json({
    ok: true,
    configured: Boolean(getApiKey()),
    timestamp: new Date().toISOString(),
  });
}
