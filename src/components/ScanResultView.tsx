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
import { useState } from 'react';
import { COUNTRY_RESOURCES } from '../../shared/countryResources.ts';
import type { ManipulationTacticName, ScanAnalysisResult } from '../../shared/types.ts';
import type { UiStrings } from '../data/translations.ts';
import { buildFamilyWhatsAppWarning, downloadReportPng } from '../utils/reportExport.ts';
import { EvidenceHighlighter } from './EvidenceHighlighter.tsx';
import { RiskGauge } from './RiskGauge.tsx';

interface ScanResultViewProps {
  result: ScanAnalysisResult;
  originalInput: string;
  familyMode: boolean;
  onToggleFamilyMode: () => void;
  onOpenRecovery: () => void;
  t: UiStrings;
}

const TACTIC_META: Record<
  ManipulationTacticName,
  { label: string; Icon: typeof Clock }
> = {
  urgency: { label: 'Urgency', Icon: Clock },
  fear: { label: 'Fear & Threat', Icon: ShieldAlert },
  authority: { label: 'False Authority', Icon: Scale },
  greed: { label: 'Greed & Reward', Icon: Coins },
  curiosity: { label: 'Curiosity Hook', Icon: HelpCircle },
  scarcity: { label: 'Artificial Scarcity', Icon: Hourglass },
  'trust-building': { label: 'Trust Building', Icon: Handshake },
};

export function ScanResultView({
  result,
  originalInput,
  familyMode,
  onToggleFamilyMode,
  onOpenRecovery,
  t,
}: ScanResultViewProps) {
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [copiedFamily, setCopiedFamily] = useState(false);
  const [copiedReply, setCopiedReply] = useState(false);

  const countryBundle = COUNTRY_RESOURCES[result.reportingInfo.country] ?? COUNTRY_RESOURCES.IN;

  const toggleStep = (index: number) => {
    setCheckedSteps((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const completedCount = Object.values(checkedSteps).filter(Boolean).length;

  const handleShareFamily = async () => {
    const message = buildFamilyWhatsAppWarning(result);
    try {
      if (navigator.share) {
        await navigator.share({ title: 'ScamShield AI Warning', text: message });
        return;
      }
    } catch {
      // Fall back to clipboard copy
    }
    try {
      await navigator.clipboard.writeText(message);
      setCopiedFamily(true);
      window.setTimeout(() => setCopiedFamily(false), 2500);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleCopyReply = async () => {
    try {
      await navigator.clipboard.writeText(result.suggestedSafeReply);
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const isRisky = result.riskScore >= 50;

  // Family Mode / Simple Mode (Large text, ultra-clear single instruction for elderly users)
  if (familyMode) {
    const bannerClass =
      result.riskScore >= 75
        ? 'border-red-300 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100'
        : result.riskScore >= 50
          ? 'border-orange-300 bg-orange-50 text-orange-950 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-100'
          : result.riskScore >= 25
            ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100'
            : 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100';

    const FamilyIcon =
      result.riskScore >= 75
        ? AlertOctagon
        : result.riskScore >= 50
          ? ShieldAlert
          : result.riskScore >= 25
            ? AlertTriangle
            : CheckCircle2;

    return (
      <div
        className="space-y-6 print-container"
        aria-live="polite"
        aria-label={`Family Mode verdict: ${result.verdict}, risk score ${result.riskScore} of 100`}
      >
        <div className={`rounded-2xl border-2 p-6 sm:p-10 ${bannerClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <FamilyIcon className="w-10 h-10 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium opacity-80">
                  {t.familyModeLabel} · Risk {result.riskScore}/100
                </p>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{result.verdict}</h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleFamilyMode}
              className="no-print px-4 py-2.5 text-sm font-semibold rounded-lg border border-current/25 hover:bg-black/5 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch to detailed view
            </button>
          </div>

          <p className="text-xl sm:text-2xl font-medium leading-relaxed mb-8">
            {result.simpleSummary}
          </p>

          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 text-slate-900 dark:text-slate-100">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">
              ONE CLEAR INSTRUCTION
            </p>
            <p className="text-2xl sm:text-3xl font-bold leading-snug">{result.simpleAction}</p>
          </div>

          <div className="no-print mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleShareFamily}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-base font-semibold transition-colors cursor-pointer"
            >
              {copiedFamily ? <Check className="w-5 h-5" /> : <Share2 className="w-5 h-5" />}
              <span>{copiedFamily ? t.copiedToast : t.shareFamilyButton}</span>
            </button>

            {countryBundle.emergencyPhoneHref && isRisky && (
              <a
                href={countryBundle.emergencyPhoneHref}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-base font-semibold transition-colors"
              >
                <PhoneCall className="w-5 h-5" />
                <span>Call Helpline {countryBundle.primaryHotline}</span>
              </a>
            )}

            <button
              type="button"
              onClick={onOpenRecovery}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-current/30 text-base font-semibold hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <LifeBuoy className="w-5 h-5" />
              <span>{t.emergencyShortcut}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 print-container" aria-live="polite">
      {/* Screen-reader friendly immediate announcement */}
      <div className="sr-only" role="status">
        Scan complete. Verdict: {result.verdict}. Risk score {result.riskScore} out of 100. {result.headline}
      </div>

      {/* Transparent fallback warning if Gemini failed */}
      {result.warningBanner && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-950 dark:text-amber-200"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{result.warningBanner}</span>
        </div>
      )}

      {/* Primary Verdict Summary Card (Understandable in 5 seconds) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          <div className="lg:col-span-4 flex justify-center lg:border-r lg:border-slate-200 dark:lg:border-slate-800 lg:pr-6">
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
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-300 capitalize">
                {result.scamType}
              </span>
              {result.impersonatedEntity && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Impersonating: {result.impersonatedEntity}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Detected: {result.detectedLanguage}</span>
              <span aria-hidden="true">·</span>
              <span>{result.analysisMode === 'hybrid' ? 'Hybrid Rules + AI' : 'Local Rules Only'}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-snug">
              {result.headline}
            </h2>

            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-3xl">
              {result.summary}
            </p>

            {/* Quick Action Bar */}
            <div className="no-print pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleFamilyMode}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.familyModeLabel}</span>
              </button>

              <button
                type="button"
                onClick={handleShareFamily}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedFamily ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedFamily ? t.copiedToast : t.shareFamilyButton}</span>
              </button>

              <button
                type="button"
                onClick={() => downloadReportPng(result)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.downloadPng}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.printPdf}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Emergency Escalation Strip when risky */}
        {isRisky && (
          <div className="no-print mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
              <LifeBuoy className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
              <span className="font-medium">{t.emergencyShortcut}</span>
            </div>
            <button
              type="button"
              onClick={onOpenRecovery}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Emergency Recovery Wizard</span>
            </button>
          </div>
        )}
      </section>

      {/* Email Header Auth Summary (when email tab used) */}
      {result.heuristicReport.emailHeaderSummary && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-3">
            <MailCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Email header forensics
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
            {result.heuristicReport.emailHeaderSummary.from && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 break-all">
                <span className="text-slate-500">From: </span>
                <span className="text-slate-900 dark:text-slate-100">
                  {result.heuristicReport.emailHeaderSummary.from}
                </span>
              </div>
            )}
            {result.heuristicReport.emailHeaderSummary.replyTo && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 break-all">
                <span className="text-slate-500">Reply-To: </span>
                <span className="text-slate-900 dark:text-slate-100">
                  {result.heuristicReport.emailHeaderSummary.replyTo}
                </span>
              </div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-600 dark:text-slate-400">
            <span>SPF: {result.heuristicReport.emailHeaderSummary.spfStatus ?? 'unknown'}</span>
            <span aria-hidden="true">·</span>
            <span>DKIM: {result.heuristicReport.emailHeaderSummary.dkimStatus ?? 'unknown'}</span>
            <span aria-hidden="true">·</span>
            <span>DMARC: {result.heuristicReport.emailHeaderSummary.dmarcStatus ?? 'unknown'}</span>
            <span aria-hidden="true">·</span>
            <span>
              Domain alignment:{' '}
              {result.heuristicReport.emailHeaderSummary.hasMismatch ? 'MISMATCH DETECTED' : 'No mismatch found'}
            </span>
          </div>
        </section>
      )}

      {/* Evidence Highlighter */}
      {originalInput.trim() && (
        <EvidenceHighlighter originalText={originalInput} redFlags={result.redFlags} t={t} />
      )}

      {/* Optional Google Search Grounding Verification */}
      {(result.groundingSources.length > 0 || result.groundingSummary) && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-2">
            <Globe className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Web brand &amp; domain verification
            </h3>
          </div>
          {result.groundingSummary && (
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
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
                    className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 hover:underline font-medium"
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

      {/* Red Flags + Manipulation Tactics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.redFlagsTitle}
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {result.redFlags.length} found
            </span>
          </div>

          {result.redFlags.length === 0 ? (
            <div className="flex items-center gap-3 py-4 text-sm text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>No significant red flags detected in this content.</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {result.redFlags.map((flag, idx) => (
                <div key={`${flag.title}-${idx}`} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {flag.title}
                    </h4>
                    <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                      {flag.severity} · {flag.source === 'heuristic' ? 'Local rule' : 'AI check'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {flag.explanation}
                  </p>
                  {flag.evidence && (
                    <p className="mt-2 font-mono text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md px-2.5 py-1.5 break-words">
                      “{flag.evidence}”
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
            {t.tacticsTitle}
          </h3>
          {result.manipulationTactics.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No social-engineering pressure tactics identified.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {result.manipulationTactics.map((item, idx) => {
                const meta = TACTIC_META[item.tactic] ?? { label: item.tactic, Icon: ShieldAlert };
                const TacticIcon = meta.Icon;
                return (
                  <div key={`${item.tactic}-${idx}`} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0">
                      <TacticIcon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {meta.label}
                      </p>
                      <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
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

      {/* Actionable Guidance: Interactive Act Now Checklist + Do Not Do */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.actNowTitle}
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {completedCount}/{result.whatToDoNow.length} done
            </span>
          </div>

          <ul className="space-y-2.5">
            {result.whatToDoNow.map((step, idx) => {
              const checked = Boolean(checkedSteps[idx]);
              return (
                <li key={idx}>
                  <label className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStep(idx)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600 shrink-0 cursor-pointer"
                    />
                    <span
                      className={`text-sm leading-relaxed ${
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {step}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Ban className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.avoidTitle}
              </h3>
            </div>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {result.whatNotToDo.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-red-600 dark:text-red-400 font-bold" aria-hidden="true">×</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <MessageSquareReply className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.suggestedReplyTitle}
                </h4>
              </div>
              {result.suggestedSafeReply.toLowerCase() !== 'do not reply' && (
                <button
                  type="button"
                  onClick={handleCopyReply}
                  className="no-print inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  {copiedReply ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedReply ? 'Copied' : 'Copy'}</span>
                </button>
              )}
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
              {result.suggestedSafeReply}
            </p>
          </div>
        </section>
      </div>

      {/* Safe Verification, Legit Alternative & Country Reporting */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.verifySafelyTitle}
          </h3>
          <ol className="space-y-2 list-decimal list-inside text-sm text-slate-700 dark:text-slate-300">
            {result.safeVerificationSteps.map((step, idx) => (
              <li key={idx} className="leading-relaxed">
                {step}
              </li>
            ))}
          </ol>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1.5">
              {t.saferAltTitle}
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {result.saferAlternativeIfLegit}
            </p>
          </div>
        </section>

        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.reportingTitle}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {countryBundle.countryName}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              {result.reportingInfo.instructions}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {countryBundle.emergencyPhoneHref ? (
              <a
                href={countryBundle.emergencyPhoneHref}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Call {result.reportingInfo.primaryHotline}</span>
              </a>
            ) : (
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {result.reportingInfo.primaryHotline}
              </span>
            )}

            <a
              href={result.reportingInfo.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{result.reportingInfo.portalName}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
