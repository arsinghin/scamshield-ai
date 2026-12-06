import type { VercelRequest, VercelResponse } from '@vercel/node';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { extractJsonString, languageName, withTimeout } from './_lib/gemini.ts';
import { resetRateLimiter } from './_lib/server.ts';

const mockGenerateContent = vi.fn();

vi.mock('@google/genai', () => ({
  ThinkingLevel: { LOW: 'LOW', MEDIUM: 'MEDIUM', HIGH: 'HIGH' },
  Type: {
    OBJECT: 'OBJECT',
    STRING: 'STRING',
    INTEGER: 'INTEGER',
    ARRAY: 'ARRAY',
    BOOLEAN: 'BOOLEAN',
  },
  GoogleGenAI: class MockGoogleGenAI {
    models = {
      generateContent: mockGenerateContent,
    };
  },
}));

import analyzeHandler from './analyze.ts';
import healthHandler from './health.ts';
import quizHandler from './quiz.ts';
import recoveryHandler from './recovery.ts';

interface MockResponseState {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
}

function createMockReqRes(
  options: {
    method?: string;
    body?: unknown;
    ip?: string;
  } = {}
): { req: VercelRequest; res: VercelResponse; state: MockResponseState } {
  const state: MockResponseState = {
    statusCode: 200,
    headers: {},
    body: null,
  };

  const req = {
    method: options.method ?? 'POST',
    body: options.body ?? {},
    headers: {
      'x-forwarded-for': options.ip ?? '203.0.113.10',
    },
    socket: { remoteAddress: options.ip ?? '203.0.113.10' },
  } as unknown as VercelRequest;

  const res = {
    setHeader(key: string, value: string) {
      state.headers[key.toLowerCase()] = value;
      return this;
    },
    status(code: number) {
      state.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      state.body = payload;
      return this;
    },
  } as unknown as VercelResponse;

  return { req, res, state };
}

const VALID_AI_ANALYSIS = {
  riskScore: 88,
  verdict: 'Dangerous',
  confidence: 'high',
  scamType: 'KYC/bank impersonation',
  detectedLanguage: 'English',
  headline: 'Fraudulent bank KYC link detected',
  summary:
    'This message impersonates SBI and pushes an unofficial .xyz domain to harvest banking credentials. Do not open the link.',
  simpleSummary: 'This is a fake bank message trying to steal your account details.',
  simpleAction: 'Delete the text and open your official bank app instead.',
  redFlags: [
    {
      title: 'Suspicious .xyz domain',
      explanation: 'Banks do not host KYC updates on .xyz domains.',
      evidence: 'http://sbi-kyc.xyz/verify',
      severity: 'critical',
    },
  ],
  manipulationTactics: [{ tactic: 'urgency', explanation: 'Threatens immediate account freeze.' }],
  impersonatedEntity: 'SBI',
  whatToDoNow: ['Delete the message', 'Report sender to 1930 or Chakshu'],
  whatNotToDo: ['Do not click the link', 'Do not share OTP'],
  safeVerificationSteps: ['Open the official YONO SBI app directly'],
  suggestedSafeReply: 'Do not reply',
  saferAlternativeIfLegit: 'Call SBI toll-free support printed on the back of your debit card.',
};

const VALID_AI_RECOVERY = {
  urgencyLevel: 'critical',
  headline: 'Act immediately to protect your account',
  reassurance: 'Stay calm and complete these containment actions in order.',
  steps: [
    {
      id: 'step-1',
      priority: 'immediate',
      title: 'Freeze bank cards and UPI',
      detail: 'Open your official bank app to disable UPI and cards immediately.',
      timeframeLabel: '0-5 mins',
    },
  ],
  evidenceChecklist: ['Save transaction UTR', 'Screenshot chat messages'],
};

const VALID_AI_QUIZ = {
  channel: 'SMS',
  sender: 'VK-KYCINF',
  subject: null,
  message: 'Your KYC expired. Click http://hdfc-kyc.xyz now.',
  isScam: true,
  scamType: 'KYC/bank impersonation',
  explanation: 'Uses an unofficial .xyz domain and threatens urgent suspension.',
  tells: ['Unofficial .xyz domain', 'Urgent threat'],
  tip: 'Always check KYC only inside your official banking app.',
};

describe('Vercel API Handlers & Server Utilities', () => {
  const originalKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimiter();
    process.env.GEMINI_API_KEY = 'test-server-key-12345';
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it('extracts JSON from markdown fences, formats language names, and times out stalled promises', async () => {
    expect(extractJsonString('```json\n{"a":1}\n```')).toBe('{"a":1}');
    expect(extractJsonString('  {"b":2}  ')).toBe('{"b":2}');
    expect(languageName('hi')).toBe('Hindi (हिन्दी)');
    expect(languageName('te')).toBe('Telugu (తెలుగు)');
    expect(languageName('en')).toBe('English');

    await expect(
      withTimeout(new Promise(() => undefined), 15, 'Test op')
    ).rejects.toThrow(/timed out/);
  });

  it('GET /api/health returns configured status and rejects POST with 405', async () => {
    const okCall = createMockReqRes({ method: 'GET' });
    healthHandler(okCall.req, okCall.res);
    expect(okCall.state.statusCode).toBe(200);
    expect(okCall.state.body).toMatchObject({ ok: true, configured: true });
    expect(okCall.state.headers['x-content-type-options']).toBe('nosniff');

    const badMethod = createMockReqRes({ method: 'POST' });
    healthHandler(badMethod.req, badMethod.res);
    expect(badMethod.state.statusCode).toBe(405);
  });

  it('POST /api/analyze returns hybrid verdict with grounding sources', async () => {
    mockGenerateContent
      .mockResolvedValueOnce({
        text: 'sbi-kyc.xyz is not owned by State Bank of India.',
        candidates: [
          {
            groundingMetadata: {
              groundingChunks: [{ web: { title: 'SBI Official', uri: 'https://sbi.co.in' } }],
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        text: JSON.stringify(VALID_AI_ANALYSIS),
      });

    const { req, res, state } = createMockReqRes({
      method: 'POST',
      body: {
        inputType: 'text',
        content: 'URGENT SBI KYC expired: http://sbi-kyc.xyz/verify',
        language: 'en',
        country: 'IN',
        useSearchGrounding: true,
      },
    });

    await analyzeHandler(req, res);
    expect(state.statusCode).toBe(200);
    expect(state.body).toMatchObject({
      analysisMode: 'hybrid',
      verdict: 'Dangerous',
      groundingSources: [{ title: 'SBI Official', uri: 'https://sbi.co.in' }],
    });
  });

  it('POST /api/analyze falls back cleanly to local heuristics if Gemini fails', async () => {
    mockGenerateContent.mockRejectedValue(new Error('Upstream 503'));

    const { req, res, state } = createMockReqRes({
      method: 'POST',
      body: {
        inputType: 'text',
        content: 'URGENT: Share OTP now at http://sbi-kyc.xyz/verify',
        language: 'en',
        country: 'IN',
        useSearchGrounding: false,
      },
    });

    await analyzeHandler(req, res);
    expect(state.statusCode).toBe(200);
    expect(state.body).toMatchObject({
      analysisMode: 'heuristics_fallback',
      aiScore: null,
    });
  });

  it('POST /api/analyze validates payloads (400), missing API key (503), and rate limiting (429)', async () => {
    const invalid = createMockReqRes({
      method: 'POST',
      body: { inputType: 'text', content: '' },
    });
    await analyzeHandler(invalid.req, invalid.res);
    expect(invalid.state.statusCode).toBe(400);

    delete process.env.GEMINI_API_KEY;
    const unconfigured = createMockReqRes({
      method: 'POST',
      body: { inputType: 'text', content: 'Check this message' },
    });
    await analyzeHandler(unconfigured.req, unconfigured.res);
    expect(unconfigured.state.statusCode).toBe(503);

    process.env.GEMINI_API_KEY = 'test-server-key-12345';
    mockGenerateContent.mockResolvedValue({ text: JSON.stringify(VALID_AI_ANALYSIS) });
    for (let i = 0; i < 30; i += 1) {
      const burst = createMockReqRes({
        method: 'POST',
        ip: '198.51.100.7',
        body: { inputType: 'text', content: 'Hello', useSearchGrounding: false },
      });
      await analyzeHandler(burst.req, burst.res);
    }
    const limited = createMockReqRes({
      method: 'POST',
      ip: '198.51.100.7',
      body: { inputType: 'text', content: 'Hello', useSearchGrounding: false },
    });
    await analyzeHandler(limited.req, limited.res);
    expect(limited.state.statusCode).toBe(429);
  });

  it('POST /api/recovery returns AI checklist and deterministic fallback covering all incident types', async () => {
    mockGenerateContent.mockResolvedValueOnce({ text: JSON.stringify(VALID_AI_RECOVERY) });

    const aiCall = createMockReqRes({
      method: 'POST',
      body: { incidents: ['sent_money'], country: 'IN', language: 'en', timeframe: 'just_now' },
    });
    await recoveryHandler(aiCall.req, aiCall.res);
    expect(aiCall.state.statusCode).toBe(200);
    expect(aiCall.state.body).toMatchObject({ mode: 'ai', urgencyLevel: 'critical' });

    mockGenerateContent.mockRejectedValueOnce(new Error('Network down'));
    const fallbackCall = createMockReqRes({
      method: 'POST',
      body: {
        incidents: [
          'sent_money',
          'shared_otp',
          'installed_app',
          'entered_password',
          'clicked_link',
          'shared_documents',
        ],
        country: 'US',
        language: 'en',
        timeframe: 'within_hour',
      },
    });
    await recoveryHandler(fallbackCall.req, fallbackCall.res);
    expect(fallbackCall.state.statusCode).toBe(200);
    expect(fallbackCall.state.body).toMatchObject({ mode: 'fallback', urgencyLevel: 'critical' });

    const badReq = createMockReqRes({ method: 'POST', body: { incidents: [] } });
    await recoveryHandler(badReq.req, badReq.res);
    expect(badReq.state.statusCode).toBe(400);
  });

  it('POST /api/analyze supports screenshot payloads and gracefully ignores grounding failures', async () => {
    mockGenerateContent
      .mockRejectedValueOnce(new Error('Grounding timeout'))
      .mockResolvedValueOnce({ text: JSON.stringify(VALID_AI_ANALYSIS) });

    const { req, res, state } = createMockReqRes({
      method: 'POST',
      body: {
        inputType: 'screenshot',
        content: 'Check http://sbi-kyc.xyz',
        imageBase64: 'iVBORw0KGgo=',
        imageMimeType: 'image/png',
        useSearchGrounding: true,
      },
    });

    await analyzeHandler(req, res);
    expect(state.statusCode).toBe(200);
    expect(state.body).toMatchObject({ analysisMode: 'hybrid', groundingSources: [] });
  });

  it('POST /api/recovery covers moderate/high urgency fallbacks and India Aadhaar lock guidance', async () => {
    mockGenerateContent.mockRejectedValueOnce(new Error('Timeout'));
    const moderate = createMockReqRes({
      method: 'POST',
      body: { incidents: ['clicked_link'], country: 'IN', language: 'en', timeframe: 'today' },
    });
    await recoveryHandler(moderate.req, moderate.res);
    expect(moderate.state.statusCode).toBe(200);
    expect(moderate.state.body).toMatchObject({ mode: 'fallback', urgencyLevel: 'moderate' });

    mockGenerateContent.mockRejectedValueOnce(new Error('Timeout'));
    const high = createMockReqRes({
      method: 'POST',
      body: {
        incidents: ['entered_password', 'shared_documents'],
        country: 'IN',
        language: 'hi',
        timeframe: 'earlier',
      },
    });
    await recoveryHandler(high.req, high.res);
    expect(high.state.statusCode).toBe(200);
    expect(high.state.body).toMatchObject({ mode: 'fallback', urgencyLevel: 'high' });
  });

  it('POST /api/quiz returns a validated scenario, rejects invalid payloads (400), and handles bad JSON (502)', async () => {
    mockGenerateContent.mockResolvedValueOnce({ text: JSON.stringify(VALID_AI_QUIZ) });

    const okCall = createMockReqRes({
      method: 'POST',
      body: { difficulty: 'medium', language: 'en' },
    });
    await quizHandler(okCall.req, okCall.res);
    expect(okCall.state.statusCode).toBe(200);
    expect(okCall.state.body).toMatchObject({ isScam: true, channel: 'SMS' });

    const invalidReq = createMockReqRes({
      method: 'POST',
      body: { difficulty: 'impossible', language: 'en' },
    });
    await quizHandler(invalidReq.req, invalidReq.res);
    expect(invalidReq.state.statusCode).toBe(400);

    mockGenerateContent.mockResolvedValueOnce({ text: '{"invalid": true}' });
    const badUpstream = createMockReqRes({
      method: 'POST',
      body: { difficulty: 'easy', language: 'en' },
    });
    await quizHandler(badUpstream.req, badUpstream.res);
    expect(badUpstream.state.statusCode).toBe(502);
  });
});
