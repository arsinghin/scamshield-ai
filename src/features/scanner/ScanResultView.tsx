import {
  AlertOctagon,
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Handshake,
  HelpCircle,
  Hourglass,
  LifeBuoy,
  MailCheck,
  MessageSquareReply,
  PhoneCall,
  Printer,
  Scale,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { EvidenceHighlighter } from '@/components/EvidenceHighlighter.tsx';
import { RiskGauge } from '@/components/RiskGauge.tsx';
import { useAppContext } from '@/hooks/useAppContext.tsx';
import { COUNTRY_RESOURCES } from '@/lib/countryResources.ts';
import { buildFamilyWhatsAppWarning, downloadReportPng } from '@/lib/reportExport.ts';
import type { ManipulationTacticName, ScanAnalysisResult } from '@/types/index.ts';

interface ScanResultViewProps {
  result: ScanAnalysisResult;
  originalInput: string;
}

const TACTIC_META: Record<ManipulationTacticName, { label: string; Icon: typeof Clock }> = {
  urgency: { label: 'Urgency', Icon: Clock },
  fear: { label: 'Fear & Threat', Icon: ShieldAlert },
  authority: { label: 'False Authority', Icon: Scale },
  greed: { label: 'Greed & Reward', Icon: Coins },
  curiosity: { label: 'Curiosity Hook', Icon: HelpCircle },
  scarcity: { label: 'Artificial Scarcity', Icon: Hourglass },
  'trust-building': { label: 'Trust Building', Icon: Handshake },
};

/**
 * Progressive-disclosure case verdict view:
 * Moves focus to the verdict heading on new results for keyboard and screen-reader users,
 * surfaces the single most important next step immediately, and supports large-print Family Mode.
 */
export function ScanResultView({ result, originalInput }: ScanResultViewProps) {
  const { familyMode, toggleFamilyMode, navigate, t } = useAppContext();
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [copiedFamily, setCopiedFamily] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setCheckedSteps({});
    headingRef.current?.focus();
  }, [result.id]);

  const countryBundle = COUNTRY_RESOURCES[result.reportingInfo.country] ?? COUNTRY_RESOURCES.IN;
  const completedCount = Object.values(checkedSteps).filter(Boolean).length;
  const isRisky = result.riskScore >= 50;

  const handleShareFamily = async () => {
    const message = buildFamilyWhatsAppWarning(result);
    try {
      if (navigator.share) {
        await navigator.share({ title: 'ScamShield AI Warning', text: message });
        return;
      }
    } catch {
      // Fall back to clipboard
    }
    try {
      await navigator.clipboard.writeText(message);
      setCopiedFamily(true);
      window.setTimeout(() => setCopiedFamily(false), 2500);
    } catch {
      // Clipboard restricted
    }
  };

  const handleCopyReply = async () => {
    try {
      await navigator.clipboard.writeText(result.suggestedSafeReply);
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 2000);
    } catch {
      // Clipboard restricted
    }
  };

  if (familyMode) {
    const FamilyIcon =
      result.riskScore >= 75
        ? AlertOctagon
        : result.riskScore >= 50
          ? ShieldAlert
          : result.riskScore >= 25
            ? AlertTriangle
            : CheckCircle2;

    const signalColor =
      result.riskScore >= 75
        ? 'var(--signal-danger)'
        : result.riskScore >= 50
          ? 'var(--signal-warn)'
          : result.riskScore >= 25
            ? 'var(--signal-caution)'
            : 'var(--signal-safe)';

    return (
      <section aria-labelledby="family-verdict-heading" className="space-y-6 print-container">
        <div
          className="rounded-xl notebook-paper p-6 sm:p-10 space-y-6"
          style={{ borderColor: signalColor, borderWidth: '2px' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <FamilyIcon
                className="w-10 h-10 shrink-0"
                style={{ color: signalColor }}
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-medium text-[var(--ink-muted)] tabular-nums">
                  {t.familyModeLabel} · Risk {result.riskScore}/100
                </p>
                <h2
                  id="family-verdict-heading"
                  ref={headingRef}
                  tabIndex={-1}
                  className="text-3xl sm:text-4xl font-bold text-[var(--ink-primary)]"
                >
                  {result.verdict}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleFamilyMode}
              className="no-print min-h-11 px-4 py-2 text-sm font-semibold rounded-lg border border-[var(--border-strong)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              Switch to detailed notes
            </button>
          </div>

          <p className="text-xl sm:text-2xl text-[var(--ink-primary)] leading-relaxed">
            {result.simpleSummary}
          </p>

          <div className="rounded-xl notebook-subtle p-6">
            <p className="text-xs font-semibold text-[var(--ink-muted)] mb-2">
              Single clear instruction
            </p>
            <p className="text-2xl sm:text-3xl font-display font-bold text-[var(--ink-primary)] leading-snug">
              {result.simpleAction}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void handleShareFamily()}
              className="inline-flex items-center gap-2 min-h-12 px-6 py-3 rounded-lg bg-[var(--accent-ink)] hover:bg-[var(--accent-ink-hover)] text-[var(--accent-ink-contrast)] text-base font-semibold cursor-pointer"
            >
              {copiedFamily ? (
                <Check className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Share2 className="w-5 h-5" aria-hidden="true" />
              )}
              <span>{copiedFamily ? t.copiedToast : t.shareFamilyButton}</span>
            </button>

            {countryBundle.emergencyPhoneHref && isRisky && (
              <a
                href={countryBundle.emergencyPhoneHref}
                className="inline-flex items-center gap-2 min-h-12 px-6 py-3 rounded-lg bg-[var(--signal-danger)] text-white text-base font-semibold"
              >
                <PhoneCall className="w-5 h-5" aria-hidden="true" />
                <span>Call Helpline {countryBundle.primaryHotline}</span>
              </a>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6 print-container">
      <div className="sr-only" role="status" aria-live="polite">
        Examination complete. Verdict: {result.verdict}. Risk score {result.riskScore} out of 100.{' '}
        {result.headline}
      </div>

      {result.warningBanner && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--signal-warn)] bg-[var(--signal-warn-bg)] px-4 py-3 text-sm text-[var(--ink-primary)]"
        >
          <AlertTriangle
            className="w-4 h-4 mt-0.5 shrink-0 text-[var(--signal-warn)]"
            aria-hidden="true"
          />
          <span>{result.warningBanner}</span>
        </div>
      )}

      {/* Case Verdict & Single Primary Next Step */}
      <section aria-labelledby="scan-verdict-heading" className="rounded-xl notebook-paper p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-4 flex justify-center lg:border-r lg:border-[var(--border-rule)] lg:pr-6">
            <RiskGauge
              score={result.riskScore}
              verdict={result.verdict}
              confidence={result.confidence}
              heuristicScore={result.heuristicScore}
              aiScore={result.aiScore}
              t={t}
            />
          </div>

          <div className="lg:col-span-8 space-y-4">
            <p className="text-xs text-[var(--ink-muted)]">
              <span className="font-semibold text-[var(--ink-primary)] capitalize">
                {result.scamType}
              </span>
              {result.impersonatedEntity && ` · Impersonating: ${result.impersonatedEntity}`}
              {` · Language: ${result.detectedLanguage}`}
              {` · ${result.analysisMode === 'hybrid' ? 'Hybrid Rules + AI' : 'Local Rules Only'}`}
            </p>

            <h2
              id="scan-verdict-heading"
              ref={headingRef}
              tabIndex={-1}
              className="text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] leading-snug"
            >
              {result.headline}
            </h2>

            <p className="text-base text-[var(--ink-secondary)] leading-relaxed max-w-3xl">
              {result.summary}
            </p>

            {/* Most important single next step surfaced first */}
            <div className="rounded-lg notebook-subtle px-4 py-3 text-sm">
              <span className="font-semibold text-[var(--ink-primary)]">First move: </span>
              <span className="text-[var(--ink-secondary)]">{result.simpleAction}</span>
            </div>

            <div className="no-print pt-1 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={toggleFamilyMode}
                className="inline-flex items-center gap-2 min-h-10 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-rule)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:border-[var(--border-strong)] cursor-pointer whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.familyModeLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleShareFamily()}
                className="inline-flex items-center gap-2 min-h-10 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--accent-ink)] hover:bg-[var(--accent-ink-hover)] text-[var(--accent-ink-contrast)] cursor-pointer whitespace-nowrap"
              >
                {copiedFamily ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedFamily ? t.copiedToast : t.shareFamilyButton}</span>
              </button>

              <button
                type="button"
                onClick={() => downloadReportPng(result)}
                className="inline-flex items-center gap-2 min-h-10 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-rule)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.downloadPng}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 min-h-10 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-rule)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.printPdf}</span>
              </button>
            </div>
          </div>
        </div>

        {isRisky && (
          <div className="no-print mt-6 pt-5 border-t border-[var(--border-rule)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-[var(--ink-secondary)]">
              <LifeBuoy
                className="w-4 h-4 text-[var(--signal-danger)] shrink-0"
                aria-hidden="true"
              />
              <span className="font-medium">{t.emergencyShortcut}</span>
            </p>
            <button
              type="button"
              onClick={() => navigate('recovery')}
              className="inline-flex items-center justify-center min-h-10 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--signal-danger)] text-white hover:opacity-95 cursor-pointer whitespace-nowrap"
            >
              Open Recovery Wizard
            </button>
          </div>
        )}
      </section>

      {/* Email Header Forensics */}
      {result.heuristicReport.emailHeaderSummary && (
        <section className="rounded-xl notebook-paper p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-3">
            <MailCheck className="w-4 h-4 text-[var(--accent-ink)]" aria-hidden="true" />
            <h3 className="text-lg font-bold text-[var(--ink-primary)]">Email header forensics</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
            {result.heuristicReport.emailHeaderSummary.from && (
              <div className="p-3 rounded-lg notebook-subtle break-all">
                <span className="text-[var(--ink-muted)]">From: </span>
                <span className="text-[var(--ink-primary)]">
                  {result.heuristicReport.emailHeaderSummary.from}
                </span>
              </div>
            )}
            {result.heuristicReport.emailHeaderSummary.replyTo && (
              <div className="p-3 rounded-lg notebook-subtle break-all">
                <span className="text-[var(--ink-muted)]">Reply-To: </span>
                <span className="text-[var(--ink-primary)]">
                  {result.heuristicReport.emailHeaderSummary.replyTo}
                </span>
              </div>
            )}
          </div>
          <p className="mt-3 text-xs font-mono text-[var(--ink-muted)]">
            SPF: {result.heuristicReport.emailHeaderSummary.spfStatus ?? 'unknown'} · DKIM:{' '}
            {result.heuristicReport.emailHeaderSummary.dkimStatus ?? 'unknown'} · DMARC:{' '}
            {result.heuristicReport.emailHeaderSummary.dmarcStatus ?? 'unknown'} · Alignment:{' '}
            {result.heuristicReport.emailHeaderSummary.hasMismatch ? 'Mismatch detected' : 'Aligned'}
          </p>
        </section>
      )}

      {originalInput.trim() && (
        <EvidenceHighlighter originalText={originalInput} redFlags={result.redFlags} t={t} />
      )}

      {(result.groundingSources.length > 0 || result.groundingSummary) && (
        <section className="rounded-xl notebook-paper p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-2">
            <Globe className="w-4 h-4 text-[var(--accent-ink)]" aria-hidden="true" />
            <h3 className="text-lg font-bold text-[var(--ink-primary)]">
              Web brand &amp; domain verification
            </h3>
          </div>
          {result.groundingSummary && (
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed mb-3">
              {result.groundingSummary}
            </p>
          )}
          {result.groundingSources.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
              {result.groundingSources.map((src) => (
                <li key={src.uri}>
                  <a
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-ink)] underline underline-offset-2 font-medium"
                  >
                    <span>{src.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Red Flags & Pressure Tactics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl notebook-paper p-5 sm:p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-lg font-bold text-[var(--ink-primary)]">{t.redFlagsTitle}</h3>
            <span className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">
              {result.redFlags.length} noted
            </span>
          </div>

          {result.redFlags.length === 0 ? (
            <p className="flex items-center gap-2.5 py-2 text-sm text-[var(--signal-safe)] font-medium">
              <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>No significant red flags detected in this sample.</span>
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-rule)]">
              {result.redFlags.map((flag, idx) => (
                <div key={`${flag.title}-${idx}`} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[var(--ink-primary)]">{flag.title}</h4>
                    <span className="text-xs text-[var(--ink-muted)] capitalize">
                      {flag.severity} · {flag.source === 'heuristic' ? 'Local rule' : 'AI review'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[var(--ink-secondary)] leading-relaxed">
                    {flag.explanation}
                  </p>
                  {flag.evidence && (
                    <p className="mt-2 font-mono text-xs text-[var(--ink-primary)] notebook-subtle rounded-md px-2.5 py-1.5 break-words">
                      “{flag.evidence}”
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl notebook-paper p-5 sm:p-6">
          <h3 className="text-lg font-bold text-[var(--ink-primary)] mb-4">{t.tacticsTitle}</h3>
          {result.manipulationTactics.length === 0 ? (
            <p className="text-sm text-[var(--ink-muted)]">
              No social-engineering pressure tactics identified.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-rule)]">
              {result.manipulationTactics.map((item, idx) => {
                const meta = TACTIC_META[item.tactic] ?? { label: item.tactic, Icon: ShieldAlert };
                const TacticIcon = meta.Icon;
                return (
                  <div key={`${item.tactic}-${idx}`} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
                    <div className="p-2 rounded-lg notebook-subtle text-[var(--ink-primary)] shrink-0">
                      <TacticIcon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink-primary)]">{meta.label}</p>
                      <p className="mt-0.5 text-sm text-[var(--ink-secondary)] leading-relaxed">
                        {item.explanation}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Checklist + Avoid + Reply */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl notebook-paper p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-lg font-bold text-[var(--ink-primary)]">{t.actNowTitle}</h3>
            <span className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">
              {completedCount}/{result.whatToDoNow.length} checked
            </span>
          </div>

          <fieldset>
            <legend className="sr-only">{t.actNowTitle}</legend>
            <ul className="space-y-2.5">
              {result.whatToDoNow.map((step, idx) => {
                const checked = Boolean(checkedSteps[idx]);
                const inputId = `act-step-${result.id}-${idx}`;
                return (
                  <li key={inputId}>
                    <label
                      htmlFor={inputId}
                      className="flex items-start gap-3 min-h-11 p-3 rounded-lg border border-[var(--border-rule)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                    >
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="mt-1 h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--accent-ink)] shrink-0 cursor-pointer"
                      />
                      <span
                        className={`text-sm leading-relaxed ${
                          checked ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {step}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        </section>

        <section className="lg:col-span-5 rounded-xl notebook-paper p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Ban className="w-4 h-4 text-[var(--signal-danger)]" aria-hidden="true" />
              <h3 className="text-lg font-bold text-[var(--ink-primary)]">{t.avoidTitle}</h3>
            </div>
            <ul className="space-y-2 text-sm text-[var(--ink-secondary)]">
              {result.whatNotToDo.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[var(--signal-danger)] font-bold" aria-hidden="true">
                    ×
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-[var(--border-rule)]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h4 className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
                <MessageSquareReply className="w-4 h-4 text-[var(--accent-ink)]" aria-hidden="true" />
                <span>{t.suggestedReplyTitle}</span>
              </h4>
              {result.suggestedSafeReply.toLowerCase() !== 'do not reply' && (
                <button
                  type="button"
                  onClick={() => void handleCopyReply()}
                  className="no-print inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-ink)] underline underline-offset-2 cursor-pointer"
                >
                  {copiedReply ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedReply ? 'Copied' : 'Copy'}</span>
                </button>
              )}
            </div>
            <p className="text-sm text-[var(--ink-secondary)] notebook-subtle rounded-lg p-3">
              {result.suggestedSafeReply}
            </p>
          </div>
        </section>
      </div>

      {/* Verification + Official Reporting */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-xl notebook-paper p-5 sm:p-6 space-y-4">
          <h3 className="text-lg font-bold text-[var(--ink-primary)]">{t.verifySafelyTitle}</h3>
          <ol className="space-y-2 list-decimal list-inside text-sm text-[var(--ink-secondary)]">
            {result.safeVerificationSteps.map((step, idx) => (
              <li key={idx} className="leading-relaxed">
                {step}
              </li>
            ))}
          </ol>

          <div className="pt-4 border-t border-[var(--border-rule)]">
            <h4 className="text-sm font-semibold text-[var(--ink-primary)] mb-1">
              {t.saferAltTitle}
            </h4>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              {result.saferAlternativeIfLegit}
            </p>
          </div>
        </section>

        <section className="lg:col-span-6 rounded-xl notebook-paper p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <h3 className="text-lg font-bold text-[var(--ink-primary)]">{t.reportingTitle}</h3>
              <span className="text-xs text-[var(--ink-muted)]">{countryBundle.countryName}</span>
            </div>
            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
              {result.reportingInfo.instructions}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {countryBundle.emergencyPhoneHref ? (
              <a
                href={countryBundle.emergencyPhoneHref}
                className="inline-flex items-center gap-2 min-h-10 px-4 py-2 rounded-lg bg-[var(--accent-ink)] text-[var(--accent-ink-contrast)] text-xs font-semibold whitespace-nowrap"
              >
                <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Call {result.reportingInfo.primaryHotline}</span>
              </a>
            ) : (
              <span className="text-xs font-semibold text-[var(--ink-primary)]">
                {result.reportingInfo.primaryHotline}
              </span>
            )}

            <a
              href={result.reportingInfo.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-10 px-4 py-2 rounded-lg border border-[var(--border-rule)] text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--surface-subtle)] whitespace-nowrap"
            >
              <span>{result.reportingInfo.portalName}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>
    </div>
    </MotionConfig>
  );
}
