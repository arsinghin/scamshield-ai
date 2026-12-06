import { describe, expect, it } from 'vitest';
import {
  analyzeEmailHeaders,
  analyzeText,
  analyzeUrl,
  extractUrlsFromText,
  getRegistrableDomain,
  runHeuristics,
} from './heuristics.ts';
import { redactSensitiveData } from './privacy.ts';
import { mergeHybridAnalysis, scoreToVerdict } from './scoring.ts';

describe('URL heuristic analyzer', () => {
  it('flags lookalike typosquatted domains and brand-in-subdomain spoofing', () => {
    const res = analyzeUrl('https://secure.hdfcbank.verify-kyc-now.xyz/login');
    expect(res.critical).toBe(true);
    expect(res.impersonatedBrand).toBe('HDFC Bank');
    expect(res.findings.some((f) => f.id.includes('url-brand-misplaced'))).toBe(true);
    expect(res.findings.some((f) => f.id.includes('url-suspicious-tld'))).toBe(true);
  });

  it('flags raw IP address hosts, missing HTTPS, and @ credential masking tricks', () => {
    const ipRes = analyzeUrl('http://192.168.10.42/sbi-kyc');
    expect(ipRes.critical).toBe(true);
    expect(ipRes.findings.some((f) => f.id.includes('url-ip-host'))).toBe(true);
    expect(ipRes.findings.some((f) => f.id.includes('url-no-https'))).toBe(true);

    const atRes = analyzeUrl('https://sbi.co.in@evil-phish.top/login');
    expect(atRes.critical).toBe(true);
    expect(atRes.findings.some((f) => f.id.includes('url-at-trick'))).toBe(true);
  });

  it('flags punycode, Unicode homoglyphs, and URL shorteners', () => {
    const punyRes = analyzeUrl('https://xn--pypal-4ve.com/signin');
    expect(punyRes.critical).toBe(true);
    expect(punyRes.findings.some((f) => f.id.includes('url-punycode'))).toBe(true);

    // Cyrillic 'а' (U+0430) mixed into paypal.com
    const homoRes = analyzeUrl('https://p\u0430ypal.com/verify');
    expect(homoRes.critical).toBe(true);
    expect(homoRes.findings.some((f) => f.id.includes('url-homoglyph'))).toBe(true);

    const shortRes = analyzeUrl('https://bit.ly/3xFakeKyc');
    expect(shortRes.findings.some((f) => f.id.includes('url-shortener'))).toBe(true);
  });

  it('does not flag clean official brand domains', () => {
    const clean = analyzeUrl('https://www.hdfcbank.com/personal/pay');
    expect(clean.findings.length).toBe(0);
    expect(clean.critical).toBe(false);
    expect(getRegistrableDomain('retail.onlinesbi.sbi.co.in')).toBe('sbi.co.in');
  });
});

describe('Text & email header heuristic analyzers', () => {
  it('detects UPI collect traps, KYC threats, gift cards, and crypto ROI scams', () => {
    const upi = analyzeText(
      'Please scan this QR code to receive ₹15,000 and enter your UPI PIN to receive funds immediately!'
    );
    expect(upi.critical).toBe(true);
    expect(upi.suggestedScamType).toBe('UPI/payment request');

    const crypto = analyzeText(
      'Join our VIP trading group for guaranteed 3x returns in 7 days! Deposit USDT today only!!!'
    );
    expect(crypto.suggestedScamType).toBe('investment/crypto');
    expect(crypto.findings.length).toBeGreaterThanOrEqual(2);
  });

  it('detects email Reply-To mismatch, brand display spoofing, and SPF/DKIM/DMARC failures', () => {
    const rawEmail = `From: "HDFC Bank Alert" <hdfc.support@gmail.com>
Reply-To: collect@evil-site.xyz
Return-Path: <bounce@mailer.top>
Authentication-Results: mx.google.com; spf=fail; dkim=fail; dmarc=fail

Update KYC immediately.`;

    const res = analyzeEmailHeaders(rawEmail);
    expect(res.critical).toBe(true);
    expect(res.summary.hasMismatch).toBe(true);
    expect(res.summary.spfStatus).toBe('fail');
    expect(res.summary.dkimStatus).toBe('fail');
    expect(res.summary.dmarcStatus).toBe('fail');
    expect(res.impersonatedEntity).toBe('HDFC Bank');
  });

  it('extracts embedded URLs and computes high composite heuristic scores on bank KYC SMS', () => {
    const sms =
      'URGENT: Dear SBI Customer, your account will be BLOCKED within 24 hours! Update KYC at http://sbi-kyc-fast.xyz/verify';
    expect(extractUrlsFromText(sms)).toContain('http://sbi-kyc-fast.xyz/verify');
    const report = runHeuristics('text', sms);
    expect(report.score).toBeGreaterThanOrEqual(70);
    expect(report.criticalTriggered).toBe(true);
  });
});

describe('Privacy Shield redaction & hybrid scoring', () => {
  it('masks phones, emails (preserving domain), Aadhaar, SSN, and OTP codes', () => {
    const input =
      'Call +91 98765 43210 or email john.doe@example.com. My OTP is 482910, Aadhaar 2345 6789 0123, SSN 123-45-6789.';
    const result = redactSensitiveData(input);
    expect(result.redactedText).toContain('[PHONE-REDACTED]');
    expect(result.redactedText).toContain('[EMAIL-USER]@example.com');
    expect(result.redactedText).toContain('[OTP-REDACTED]');
    expect(result.redactedText).toContain('[ID-12DIGIT-REDACTED]');
    expect(result.redactedText).toContain('[SSN-REDACTED]');
    expect(result.totalMasked).toBe(5);
  });

  it('enforces critical safety floor when merging hybrid scores', () => {
    const heuristics = runHeuristics('url', 'https://sbi.co.in@evil-phish.xyz/kyc');
    const merged = mergeHybridAnalysis({
      id: 'test-1',
      inputType: 'url',
      language: 'en',
      country: 'IN',
      analyzedTextSnippet: 'https://sbi.co.in@evil-phish.xyz/kyc',
      heuristics,
      ai: {
        riskScore: 40,
        verdict: 'Suspicious',
        confidence: 'medium',
        scamType: 'phishing',
        detectedLanguage: 'English',
        headline: 'Suspicious link',
        summary: 'Looks risky. Do not click.',
        simpleSummary: 'Do not click this link.',
        simpleAction: 'Delete this message.',
        redFlags: [],
        manipulationTactics: [],
        impersonatedEntity: 'SBI',
        whatToDoNow: ['Close tab'],
        whatNotToDo: ['Do not login'],
        safeVerificationSteps: ['Open official app'],
        suggestedSafeReply: 'Do not reply',
        saferAlternativeIfLegit: 'Type sbi.co.in manually',
      },
      groundingSources: [],
    });

    expect(merged.riskScore).toBeGreaterThanOrEqual(68);
    expect(scoreToVerdict(merged.riskScore)).toBe(merged.verdict);
  });
});
