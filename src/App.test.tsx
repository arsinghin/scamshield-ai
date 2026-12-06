import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RecoveryPlanResponse, ScanAnalysisResult } from '@/types/index.ts';
import App from './App.tsx';

const MOCK_SCAN_RESULT: ScanAnalysisResult = {
  id: 'scan_ui_test_1',
  timestamp: new Date().toISOString(),
  inputType: 'text',
  language: 'en',
  detectedLanguage: 'English',
  riskScore: 91,
  heuristicScore: 84,
  aiScore: 94,
  verdict: 'Dangerous',
  confidence: 'high',
  scamType: 'KYC/bank impersonation',
  headline: 'High-risk bank KYC phishing attempt',
  summary:
    'This SMS falsely claims your SBI account will be blocked and points to an unofficial .xyz website. Do not tap the link or share any OTP.',
  simpleSummary: 'This is a fake bank text trying to steal your banking details.',
  simpleAction: 'Delete this message and do not click the link.',
  redFlags: [
    {
      title: 'Unofficial .xyz banking link',
      explanation: 'SBI never hosts KYC updates on .xyz domains.',
      evidence: 'http://sbi-yono-kyc-verify.xyz/pan-update',
      severity: 'critical',
      source: 'hybrid',
    },
  ],
  manipulationTactics: [
    { tactic: 'urgency', explanation: 'Uses a 24-hour deadline to rush your decision.' },
  ],
  impersonatedEntity: 'SBI',
  whatToDoNow: ['Delete the SMS immediately', 'Block the sender'],
  whatNotToDo: ['Do not click the link', 'Never share an OTP'],
  safeVerificationSteps: ['Open the official YONO SBI app directly'],
  suggestedSafeReply: 'Do not reply',
  reportingInfo: {
    country: 'IN',
    primaryHotline: '1930',
    hotlineLabel: 'National Cybercrime Helpline (24x7)',
    portalName: 'National Cyber Crime Reporting Portal',
    portalUrl: 'https://cybercrime.gov.in',
    instructions: 'Dial 1930 immediately for financial fraud.',
  },
  saferAlternativeIfLegit: 'Call the toll-free number printed on the back of your debit card.',
  heuristicReport: {
    score: 84,
    findings: [],
    extractedUrls: ['http://sbi-yono-kyc-verify.xyz/pan-update'],
    suggestedScamType: 'KYC/bank impersonation',
    impersonatedEntity: 'SBI',
    criticalTriggered: true,
  },
  groundingSources: [],
  analysisMode: 'hybrid',
  analyzedTextSnippet: 'URGENT: Dear SBI Customer, your YONO SBI account will be BLOCKED...',
};

const MOCK_RECOVERY_PLAN: RecoveryPlanResponse = {
  urgencyLevel: 'critical',
  headline: 'Act now to freeze compromised channels',
  reassurance: 'Stay calm and follow these steps one at a time.',
  steps: [
    {
      id: 'r1',
      priority: 'immediate',
      title: 'Freeze bank cards and UPI',
      detail: 'Use your official bank app to freeze payments immediately.',
      timeframeLabel: '0–5 min',
    },
  ],
  evidenceChecklist: ['Save transaction UTR and SMS screenshots'],
  reportingInfo: MOCK_SCAN_RESULT.reportingInfo,
  mode: 'ai',
};

function installMockFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      let payload: unknown = { ok: true, configured: true, timestamp: new Date().toISOString() };
      if (url.includes('/api/analyze')) payload = MOCK_SCAN_RESULT;
      else if (url.includes('/api/recovery')) payload = MOCK_RECOVERY_PLAN;
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    })
  );
}

describe('ScamShield AI User Flows & WCAG Accessibility', () => {
  beforeEach(() => {
    installMockFetch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('scans a one-click sample scam and renders the hybrid verdict and evidence highlighter', async () => {
    const user = userEvent.setup();
    render(<App />);

    const sampleBtn = await screen.findByRole('button', { name: /Bank KYC SMS/i });
    await user.click(sampleBtn);

    expect(
      await screen.findByRole('heading', { name: /High-risk bank KYC phishing attempt/i })
    ).toBeInTheDocument();
    expect(screen.getAllByText(/91/).length).toBeGreaterThan(0);
  });

  it('toggles light/dark theme and switches language with synced <html lang>', async () => {
    const user = userEvent.setup();
    render(<App />);

    const themeButton = await screen.findByRole('button', { name: /Switch to dark theme/i });
    expect(themeButton).toHaveAttribute('aria-pressed', 'false');
    await user.click(themeButton);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(screen.getByRole('button', { name: /Switch to light theme/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    const langSelect = screen.getByLabelText(/Select language/i);
    await user.selectOptions(langSelect, 'hi');
    expect(document.documentElement.lang).toBe('hi');
  });

  it('runs the Emergency Recovery Wizard and renders actionable checklist steps', async () => {
    const user = userEvent.setup();
    window.location.hash = '#recovery';
    render(<App />);

    const buildButton = await screen.findByRole('button', {
      name: /Build my recovery checklist/i,
    });
    await user.click(buildButton);

    expect(
      await screen.findByRole('heading', { name: /Act now to freeze compromised channels/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Freeze bank cards and UPI/i)).toBeInTheDocument();
  });

  it('supports clearing local history with non-destructive Undo', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      'scamshield_history_v1',
      JSON.stringify([
        {
          id: MOCK_SCAN_RESULT.id,
          timestamp: MOCK_SCAN_RESULT.timestamp,
          inputType: 'text',
          snippet: MOCK_SCAN_RESULT.analyzedTextSnippet,
          result: MOCK_SCAN_RESULT,
        },
      ])
    );
    window.location.hash = '#trends';
    render(<App />);

    const clearBtn = await screen.findByRole('button', { name: /Clear local history/i });
    await user.click(clearBtn);

    const undoBtn = await screen.findByRole('button', { name: /Undo/i });
    await user.click(undoBtn);

    expect(await screen.findByText(/Recent case log/i)).toBeInTheDocument();
  });

  it.each([
    ['scanner', /Inspect a suspicious message/i],
    ['recovery', /Emergency Recovery Wizard/i],
    ['quiz', /Scam IQ Simulator/i],
    ['trends', /Local History & Trends/i],
    ['playbook', /Field Playbook/i],
    ['accessibility', /Accessibility Statement/i],
  ] as const)(
    'passes axe-core automated accessibility checks on %s view in both light and dark themes',
    async (hash, headingPattern) => {
      window.location.hash = `#${hash}`;
      const { container } = render(<App />);
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: headingPattern })).toBeInTheDocument();
      });

      const lightResults = await axe(container);
      expect(lightResults.violations).toEqual([]);

      document.documentElement.classList.add('dark');
      const darkResults = await axe(container);
      expect(darkResults.violations).toEqual([]);
    }
  );
});
