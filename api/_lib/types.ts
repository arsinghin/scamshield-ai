import type { IncomingMessage, ServerResponse } from 'node:http';

/** Minimal serverless HTTP request contract compatible with Vercel Node.js functions. */
export interface ApiRequest extends IncomingMessage {
  query?: Record<string, string | string[]>;
  cookies?: Record<string, string>;
  body?: unknown;
}

/** Minimal serverless HTTP response contract compatible with Vercel Node.js functions. */
export interface ApiResponse extends ServerResponse {
  status: (statusCode: number) => ApiResponse;
  json: (body: unknown) => ApiResponse;
  send: (body: unknown) => ApiResponse;
}
