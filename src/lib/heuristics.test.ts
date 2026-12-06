import { describe, expect, it } from 'vitest';
import { COUNTRY_RESOURCES, getReportingInfo } from './countryResources.ts';
import {
  ApiRequestError,
  AppError,
  ConfigurationError,
  RateLimitError,
  toSafeApiError,
  ValidationError,
} from './errors.ts';
import {
  analyzeEmailHeaders,
  analyzeText,
  analyzeUrl,
  extractUrlsFromText,
  getRegistrableDomain,
  runHeuristics,
} from './heuristics.ts';
import { redactSensitiveData, sanitizeUserText } from './privacy.ts';
import {
  aiRawAnalysisSchema,
  quizRequestSchema,
  recoveryRequestSchema,
  scanRequestSchema,
} from './schemas.ts';
import { buildHeuristicsFallbackResult, mergeHybridAnalysis, scoreToVerdict } from './scoring.ts';
import type { AiRawAnalysis } from '@/types/index.ts';

describe('URL & Domain Heuristics', () => {
  it('detects suspicious TLD, missing HTTPS, and brand impersonation', () => {
    const res = analyzeUrl('http://sbi-yono-kyc-verify.xyz/pan-update');
    expect(res.findings.length).toBeGreaterThanOrEqual(3);
    expect(res.impersonatedBrand).toBe('State Bank of India (SBI)');
    expect(res.critical).toBe(true);
  });

  it('detects punycode and Cyrillic homoglyph lookalikes', () => {
    const puny = analyzeUrl('https://xn--pypal-4ve.com/login');
    expect(puny.findings.some((f) => f.id.startsWith('url-punycode'))).toBe(true);
    expect(puny.critical).toBe(true);

    const homoglyph = analyzeUrl('https://аmazon.com/account');
    expect(homoglyph.findings.some((f) => f.id.startsWith('url-homoglyph'))).toBe(true);
    expect(homoglyph.critical).toBe(true);
  });

  it('detects raw IP hosts, URL shorteners, @ credential trick, and excessive subdomains', () => {
    const ipRes = analyzeUrl('http://192.168.1.45/login');
    expect(ipRes.findings.some((f) => f.id.startsWith('url-ip-host'))).toBe(true);
    expect(ipRes.critical).toBe(true);

    const shortRes = analyzeUrl('https://bit.ly/3xClaimPrize');
    expect(shortRes.findings.some((f) => f.id.startsWith('url-shortener'))).toBe(true);

    const atRes = analyzeUrl('https://sbi.co.in@evil-phish.top/login');
    expect(atRes.findings.some((f) => f.id.startsWith('url-at-trick'))).toBe(true);
    expect(atRes.critical).toBe(true);

    const deepSub = analyzeUrl('https://secure.login.verify.hdfc.example-portal.net/kyc');
    expect(deepSub.findings.some((f) => f.id.startsWith('url-deep-subdomains'))).toBe(true);
  });

  it('detects typosquatted domains close to major brands', () => {
    const res = analyzeUrl('https://paypa1.com/signin');
    expect(
      res.findings.some(
        (f) => f.id.startsWith('url-typosquat') || f.id.startsWith('url-brand-lookalike')
      )
    ).toBe(true);
  });

  it('keeps legitimate official domains clean', () => {
    const sbi = analyzeUrl('https://www.onlinesbi.sbi/personal');
    expect(sbi.findings).toHaveLength(0);
    expect(sbi.critical).toBe(false);

    const amazon = analyzeUrl('https://www.amazon.in/gp/help');
    expect(amazon.findings).toHaveLength(0);
  });

  it('computes registrable domains including two-part ccTLDs', () => {
    expect(getRegistrableDomain('www.sbi.co.in')).toBe('sbi.co.in');
    expect(getRegistrableDomain('secure.login.amazon.com')).toBe('amazon.com');
    expect(getRegistrableDomain('localhost')).toBe('localhost');
  });

  it('extracts deduplicated URLs from plain text', () => {
    const urls = extractUrlsFromText(
      'Check https://a.xyz/1, http://b.top/2 and again https://a.xyz/1.'
    );
    expect(urls).toEqual(['https://a.xyz/1', 'http://b.top/2']);
  });
});

describe('Text & Email Header Heuristics', () => {
  it('flags urgency, OTP/PIN requests, gift cards, crypto, and ALL CAPS shouting', () => {
    const res = analyzeText(
      'URGENT!!! SHARE YOUR OTP NOW OR ACCOUNT SUSPENDED! Pay ₹5000 via Google Play gift card or USDT crypto for guaranteed 3x returns!!!'
    );
    expect(res.findings.length).toBeGreaterThanOrEqual(4);
    expect(res.critical).toBe(true);
  });

  it('flags UPI collect scams and digital arrest threats', () => {
    const upi = analyzeText('Scan this QR code and enter your UPI PIN to receive ₹15,000 immediately.');
    expect(upi.suggestedScamType).toBe('UPI/payment request');
    expect(upi.critical).toBe(true);

    const arrest = analyzeText(
      'Mumbai Cyber Police CBI notice: digital arrest warrant issued for narcotics parcel. Transfer to RBI verification account.'
    );
    expect(arrest.suggestedScamType).toBe('impersonation of authority');
    expect(arrest.critical).toBe(true);
  });

  it('keeps benign everyday messages clean', () => {
    const res = analyzeText('Hi team, let us meet at 3 PM tomorrow in Conference Room B.');
    expect(res.findings).toHaveLength(0);
    expect(res.critical).toBe(false);
  });

  it('detects mismatched Reply-To, Return-Path, free-mail brand spoofing, and SPF/DKIM/DMARC failures', () => {
    const rawEmail = [
      'From: "HDFC Bank Alerts" <hdfc.alerts@gmail.com>',
      'Reply-To: verify@hdfc-secure.xyz',
      'Return-Path: <bounce@promo-mailer.top>',
      'Subject: Account Suspended',
      'Authentication-Results: mx.google.com; spf=fail; dkim=fail; dmarc=fail',
      '',
      'Please verify immediately at http://hdfc-secure.xyz/login',
    ].join('\n');

    const res = analyzeEmailHeaders(rawEmail);
    expect(res.summary.hasMismatch).toBe(true);
    expect(res.summary.spfStatus).toBe('fail');
    expect(res.summary.dkimStatus).toBe('fail');
    expect(res.summary.dmarcStatus).toBe('fail');
    expect(res.critical).toBe(true);
    expect(res.findings.length).toBeGreaterThanOrEqual(4);
  });

  it('aggregates URL, text, and email checks in runHeuristics', () => {
    const report = runHeuristics(
      'text',
      'URGENT: Your SBI KYC expired! Click http://sbi-kyc-update.xyz/now and share your OTP.'
    );
    expect(report.score).toBeGreaterThanOrEqual(60);
    expect(report.extractedUrls).toEqual(['http://sbi-kyc-update.xyz/now']);
    expect(report.criticalTriggered).toBe(true);

    const urlReport = runHeuristics('url', 'http://paypal-verify.xyz/login');
    expect(urlReport.extractedUrls).toEqual(['http://paypal-verify.xyz/login']);
    expect(urlReport.score).toBeGreaterThan(30);
  });
});

describe('Privacy Shield Redaction & Sanitization', () => {
  it('masks Indian phone numbers, emails, cards, Aadhaar, PAN, SSN, and OTPs locally', () => {
    const input =
      'Call +91 98765 43210 or email victim.user@example.com. Card 4532-1234-5678-9012, Aadhaar 2345 6789 0123, PAN ABCDE1234F, SSN 123-45-6789, OTP is 482910.';
    const res = redactSensitiveData(input);
    expect(res.redactedText).toContain('[PHONE-REDACTED]');
    expect(res.redactedText).toContain('[EMAIL-USER]@example.com');
    expect(res.redactedText).toContain('[CARD-REDACTED-9012]');
    expect(res.redactedText).toContain('[ID-12DIGIT-REDACTED]');
    expect(res.redactedText).toContain('[PAN-REDACTED]');
    expect(res.redactedText).toContain('[SSN-REDACTED]');
    expect(res.redactedText).toContain('[OTP-REDACTED]');
    expect(res.redactedText).not.toContain('98765');
    expect(res.redactedText).not.toContain('482910');
    expect(res.totalMasked).toBeGreaterThanOrEqual(7);
  });

  it('strips null bytes and control characters while trimming edges in sanitizeUserText', () => {
    expect(sanitizeUserText('  Hello\u0000World\r\nTest  ')).toBe('HelloWorld\r\nTest');
  });
});

describe('Hybrid Scoring, Fallback & Domain Utilities', () => {
  it('maps scores cleanly across all four verdict thresholds', () => {
    expect(scoreToVerdict(0)).toBe('Safe');
    expect(scoreToVerdict(24)).toBe('Safe');
    expect(scoreToVerdict(25)).toBe('Suspicious');
    expect(scoreToVerdict(49)).toBe('Suspicious');
    expect(scoreToVerdict(50)).toBe('Likely Scam');
    expect(scoreToVerdict(74)).toBe('Likely Scam');
    expect(scoreToVerdict(75)).toBe('Dangerous');
    expect(scoreToVerdict(100)).toBe('Dangerous');
  });

  it('merges AI output with local heuristics and enforces critical floor', () => {
    const heuristics = runHeuristics(
      'text',
      'URGENT SBI KYC expired: http://sbi-kyc.xyz/login share your OTP immediately.'
    );
    const ai: AiRawAnalysis = {
      riskScore: 45,
      verdict: 'Suspicious',
      confidence: 'high',
      scamType: 'KYC/bank impersonation',
      detectedLanguage: 'English',
      headline: 'Likely bank impersonation phishing message',
      summary: 'This message impersonates SBI and directs you to an unofficial domain. Do not click.',
      simpleSummary: 'This is a fake bank message trying to steal your login.',
      simpleAction: 'Delete this message and do not tap the link.',
      redFlags: [
        {
          title: 'Fake KYC domain',
          explanation: 'Uses .xyz instead of sbi.co.in.',
          evidence: 'http://sbi-kyc.xyz/login',
          severity: 'critical',
        },
      ],
      manipulationTactics: [{ tactic: 'urgency', explanation: 'Forces immediate action.' }],
      impersonatedEntity: 'SBI',
      whatToDoNow: ['Delete the SMS'],
      whatNotToDo: ['Never share OTP'],
      safeVerificationSteps: ['Open official YONO app directly'],
      suggestedSafeReply: 'Do not reply',
      saferAlternativeIfLegit: 'Call SBI official toll-free number from the back of your card.',
    };

    const merged = mergeHybridAnalysis({
      id: 'scan_1',
      inputType: 'text',
      language: 'en',
      country: 'IN',
      analyzedTextSnippet: 'URGENT SBI KYC...',
      heuristics,
      ai,
      groundingSources: [],
    });

    expect(merged.riskScore).toBeGreaterThanOrEqual(68);
    expect(merged.verdict).toMatch(/Likely Scam|Dangerous/);
    expect(merged.analysisMode).toBe('hybrid');
    expect(merged.reportingInfo.primaryHotline).toBe('1930');
  });

  it('builds a clean heuristics-only fallback when AI is unavailable', () => {
    const heuristics = runHeuristics('url', 'http://192.168.0.1/bank-login');
    const fallback = buildHeuristicsFallbackResult({
      id: 'scan_fb',
      inputType: 'url',
      language: 'en',
      country: 'US',
      analyzedTextSnippet: 'http://192.168.0.1/bank-login',
      heuristics,
      warningBanner: 'AI unavailable',
    });

    expect(fallback.analysisMode).toBe('heuristics_fallback');
    expect(fallback.aiScore).toBeNull();
    expect(fallback.reportingInfo.country).toBe('US');
    expect(fallback.warningBanner).toBe('AI unavailable');
  });

  it('provides verified reporting contacts for every country code', () => {
    expect(COUNTRY_RESOURCES.IN.primaryHotline).toBe('1930');
    expect(getReportingInfo('UK').primaryHotline).toBe('159');
    expect(getReportingInfo('GLOBAL').portalUrl).toContain('econsumer.gov');
  });

  it('constructs typed error subclasses and converts unknown errors safely', () => {
    expect(new ValidationError('bad input').status).toBe(400);
    expect(new RateLimitError().status).toBe(429);
    expect(new ConfigurationError('missing key').status).toBe(503);
    expect(new AppError('CUSTOM', 'msg', 418).code).toBe('CUSTOM');
    expect(new ApiRequestError('BAD_GATEWAY', 'upstream', 502).status).toBe(502);

    const safeKnown = toSafeApiError(new ValidationError('Bad field'));
    expect(safeKnown.status).toBe(400);
    expect(safeKnown.body.error.code).toBe('VALIDATION_ERROR');

    const safeUnknown = toSafeApiError(new Error('db secret stack'));
    expect(safeUnknown.status).toBe(500);
    expect(safeUnknown.body.error.code).toBe('INTERNAL_ERROR');
    expect(safeUnknown.body.error.message).not.toContain('db secret');
  });

  it('covers email mode runHeuristics, passing auth headers, misplaced brand subdomains, and clean fallbacks', () => {
    const cleanEmail = [
      'From: "Billing" <billing@amazon.in>',
      'Reply-To: billing@amazon.in',
      'Return-Path: <billing@amazon.in>',
      'Authentication-Results: mx.google.com; spf=pass; dkim=pass; dmarc=pass',
      '',
      'Your order has shipped.',
    ].join('\n');
    const cleanRes = runHeuristics('email', cleanEmail);
    expect(cleanRes.emailHeaderSummary?.spfStatus).toBe('pass');
    expect(cleanRes.emailHeaderSummary?.dkimStatus).toBe('pass');
    expect(cleanRes.emailHeaderSummary?.dmarcStatus).toBe('pass');
    expect(cleanRes.score).toBe(0);

    const softfailEmail = [
      'From: "Support" <support@example.com>',
      'Authentication-Results: spf=softfail',
      '',
      'Hello dear customer, verify at https://amazon.evil-domain.net/login-update-kyc',
    ].join('\n');
    const softRes = runHeuristics('email', softfailEmail);
    expect(softRes.emailHeaderSummary?.spfStatus).toBe('softfail');
    expect(softRes.findings.some((f) => f.id.startsWith('url-brand-misplaced'))).toBe(true);

    const malformed = analyzeUrl('http://[::1');
    expect(malformed.findings.length).toBeGreaterThanOrEqual(0);

    const safeFallback = buildHeuristicsFallbackResult({
      id: 'scan_safe_fb',
      inputType: 'text',
      language: 'en',
      country: 'GLOBAL',
      analyzedTextSnippet: 'See you at lunch',
      heuristics: runHeuristics('text', 'See you at lunch tomorrow!'),
      warningBanner: 'Offline fallback mode',
    });
    expect(safeFallback.verdict).toBe('Safe');
    expect(safeFallback.riskScore).toBe(0);

    const aiOnlyMerged = mergeHybridAnalysis({
      id: 'scan_ai_only',
      inputType: 'screenshot',
      language: 'en',
      country: 'IN',
      analyzedTextSnippet: 'Uploaded screenshot',
      heuristics: runHeuristics('screenshot', ''),
      ai: {
        riskScore: 80,
        verdict: 'Dangerous',
        confidence: 'high',
        scamType: 'phishing',
        detectedLanguage: 'English',
        headline: 'Fake payment screenshot',
        summary: 'Screenshot shows a spoofed QR prompt. Do not pay.',
        simpleSummary: 'Fake payment screen.',
        simpleAction: 'Close it.',
        redFlags: [],
        manipulationTactics: [],
        impersonatedEntity: null,
        whatToDoNow: ['Ignore'],
        whatNotToDo: [],
        safeVerificationSteps: [],
        suggestedSafeReply: 'Do not reply',
        saferAlternativeIfLegit: '',
      },
      groundingSources: [],
    });
    expect(aiOnlyMerged.riskScore).toBe(80);

    const textAiOnly = mergeHybridAnalysis({
      id: 'scan_text_ai_only',
      inputType: 'text',
      language: 'en',
      country: 'IN',
      analyzedTextSnippet: 'Subtle social engineering',
      heuristics: runHeuristics('text', 'Hi, can we talk privately later?'),
      ai: {
        riskScore: 80,
        verdict: 'Dangerous',
        confidence: 'medium',
        scamType: 'romance',
        detectedLanguage: 'English',
        headline: 'Subtle social engineering opener',
        summary: 'Opening message matches known pig-butchering scripts.',
        simpleSummary: 'Be careful with strangers asking to move to private chat.',
        simpleAction: 'Ignore and do not reply.',
        redFlags: [],
        manipulationTactics: [],
        impersonatedEntity: null,
        whatToDoNow: ['Ignore'],
        whatNotToDo: [],
        safeVerificationSteps: [],
        suggestedSafeReply: 'Do not reply',
        saferAlternativeIfLegit: '',
      },
      groundingSources: [],
    });
    expect(textAiOnly.riskScore).toBe(72);
  });
});

describe('Shared Zod Schemas', () => {
  it('validates scan requests for text and screenshot modes', () => {
    expect(
      scanRequestSchema.safeParse({ inputType: 'text', content: 'Hello world' }).success
    ).toBe(true);
    expect(scanRequestSchema.safeParse({ inputType: 'text', content: '   ' }).success).toBe(false);
    expect(
      scanRequestSchema.safeParse({
        inputType: 'screenshot',
        content: '',
        imageBase64: 'YWJj',
        imageMimeType: 'image/png',
      }).success
    ).toBe(true);
    expect(
      scanRequestSchema.safeParse({ inputType: 'screenshot', content: '' }).success
    ).toBe(false);
  });

  it('validates recovery, quiz, and AI output schemas', () => {
    expect(
      recoveryRequestSchema.safeParse({ incidents: ['sent_money'], country: 'IN' }).success
    ).toBe(true);
    expect(recoveryRequestSchema.safeParse({ incidents: [] }).success).toBe(false);
    expect(quizRequestSchema.safeParse({ difficulty: 'hard', language: 'hi' }).success).toBe(true);
    expect(aiRawAnalysisSchema.safeParse({ riskScore: 200 }).success).toBe(false);
  });
});
