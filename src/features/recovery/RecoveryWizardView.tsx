import { useId, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  ExternalLink,
  LifeBuoy,
  Loader2,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';
import { LIMITS } from '@/config/constants.ts';
import { useAppContext } from '@/hooks/useAppContext.tsx';
import { COUNTRY_RESOURCES } from '@/lib/countryResources.ts';
import { ApiRequestError } from '@/lib/errors.ts';
import { generateRecoveryPlan } from '@/services/api.ts';
import type {
  CountryCode,
  RecoveryActionStep,
  RecoveryIncidentType,
  RecoveryPlanResponse,
  RecoveryTimeframe,
} from '@/types/index.ts';

const INCIDENTS: readonly { id: RecoveryIncidentType; label: string; detail: string }[] = [
  {
    id: 'clicked_link',
    label: 'Clicked a suspicious link',
    detail: 'Opened a phishing URL without submitting details',
  },
  {
    id: 'shared_otp',
    label: 'Shared an OTP, PIN, or CVV',
    detail: 'Read out a code or entered it on a suspicious screen',
  },
  {
    id: 'sent_money',
    label: 'Sent money via UPI, card, or bank',
    detail: 'Authorized a transfer, QR payment, or gift card',
  },
  {
    id: 'entered_password',
    label: 'Entered a password on a fake page',
    detail: 'Typed email, banking, or social login credentials',
  },
  {
    id: 'installed_app',
    label: 'Installed an APK or remote-access app',
    detail: 'Installed AnyDesk, TeamViewer, QuickSupport, or an unknown APK',
  },
  {
    id: 'shared_documents',
    label: 'Shared Aadhaar, PAN, passport, or SSN',
    detail: 'Sent identity photos or personal records to a scammer',
  },
];

const TIMEFRAMES: readonly { id: RecoveryTimeframe; label: string }[] = [
  { id: 'just_now', label: 'Just now (under 15 mins)' },
  { id: 'within_hour', label: 'Within the last hour' },
  { id: 'today', label: 'Earlier today' },
  { id: 'earlier', label: 'Yesterday or earlier' },
];

const PRIORITY_STYLES: Record<RecoveryActionStep['priority'], string> = {
  immediate:
    'bg-[var(--signal-danger-bg)] text-[var(--signal-danger)] border-[var(--signal-danger-border)]',
  first_hour:
    'bg-[var(--signal-caution-bg)] text-[var(--signal-caution)] border-[var(--border-strong)]',
  evidence_report:
    'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] border-[var(--border-rule)]',
};

const PRIORITY_LABELS: Record<RecoveryActionStep['priority'], string> = {
  immediate: 'Act immediately',
  first_hour: 'First hour',
  evidence_report: 'Evidence & report',
};

/** Emergency containment wizard generating a calm, country-specific, time-prioritized checklist. */
export function RecoveryWizardView() {
  const { country, setCountry, language, t } = useAppContext();
  const [selectedIncidents, setSelectedIncidents] = useState<RecoveryIncidentType[]>(['sent_money']);
  const [timeframe, setTimeframe] = useState<RecoveryTimeframe>('just_now');
  const [contextText, setContextText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<RecoveryPlanResponse | null>(null);
  const [doneSteps, setDoneSteps] = useState<Record<string, boolean>>({});

  const countrySelectId = useId();
  const contextId = useId();
  const resources = COUNTRY_RESOURCES[country] ?? COUNTRY_RESOURCES.IN;

  const toggleIncident = (id: RecoveryIncidentType) => {
    setSelectedIncidents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    if (selectedIncidents.length === 0) {
      setError('Select at least one thing that happened to build your checklist.');
      return;
    }
    setError(null);
    setLoading(true);
    setDoneSteps({});
    try {
      const response = await generateRecoveryPlan({
        incidents: selectedIncidents,
        country,
        language,
        timeframe,
        context: contextText.trim() || undefined,
      });
      setPlan(response);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
      } else {
        setError('Could not build the recovery checklist. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleStep = (stepId: string) => {
    setDoneSteps((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  return (
    <div className="space-y-8">
      <header className="space-y-2 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--signal-danger)]">
          <LifeBuoy className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Emergency response</span>
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-primary)] leading-tight">
          {t.recoveryTitle}
        </h1>
        <p className="text-base text-[var(--ink-secondary)]">{t.recoverySubtitle}</p>
      </header>

      <section
        aria-label="Immediate official helplines"
        className="rounded-xl border border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)] p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)] flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-[var(--signal-danger)]" aria-hidden="true" />
              <span>Official helplines — {resources.countryName}</span>
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">{resources.instructions}</p>
          </div>
          <div className="shrink-0">
            <label htmlFor={countrySelectId} className="sr-only">
              Country for emergency reporting contacts
            </label>
            <select
              id={countrySelectId}
              value={country}
              onChange={(e) => setCountry(e.target.value as CountryCode)}
              className="min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-paper)] px-3 py-2 text-sm font-medium text-[var(--ink-primary)]"
            >
              {Object.values(COUNTRY_RESOURCES).map((item) => (
                <option key={item.country} value={item.country}>
                  {item.countryName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="rounded-lg bg-[var(--surface-paper)] border border-[var(--border-rule)] p-3.5 flex flex-col justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                {resources.hotlineLabel}
              </p>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">{resources.bankActionTip}</p>
            </div>
            <div className="pt-1">
              {resources.emergencyPhoneHref ? (
                <a
                  href={resources.emergencyPhoneHref}
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-mono font-semibold bg-[var(--signal-danger)] text-white"
                >
                  <PhoneCall className="w-3 h-3" aria-hidden="true" />
                  <span>Call {resources.primaryHotline}</span>
                </a>
              ) : (
                <span className="text-xs font-mono font-semibold text-[var(--ink-primary)]">
                  {resources.primaryHotline}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg bg-[var(--surface-paper)] border border-[var(--border-rule)] p-3.5 flex flex-col justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                {resources.portalName}
              </p>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                Primary government portal for logging cybercrime complaints and UTR numbers.
              </p>
            </div>
            <div className="pt-1">
              <a
                href={resources.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium border border-[var(--border-strong)] text-[var(--accent-ink)] hover:underline"
              >
                <span>Open portal</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
          </div>

          {resources.secondaryPortalName && resources.secondaryPortalUrl ? (
            <div className="rounded-lg bg-[var(--surface-paper)] border border-[var(--border-rule)] p-3.5 flex flex-col justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  {resources.secondaryPortalName}
                </p>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  Secondary channel for reporting scam phone numbers, phishing links, or texts.
                </p>
              </div>
              <div className="pt-1">
                <a
                  href={resources.secondaryPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium border border-[var(--border-strong)] text-[var(--accent-ink)] hover:underline"
                >
                  <span>Report scam contact</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section
        aria-label="Build custom recovery plan"
        className="notebook-paper rounded-xl p-5 sm:p-6 space-y-6"
      >
        <fieldset className="space-y-3">
          <legend className="font-display text-lg font-semibold text-[var(--ink-primary)]">
            1. What happened? (Select all that apply)
          </legend>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {INCIDENTS.map((item) => {
              const selected = selectedIncidents.includes(item.id);
              const inputId = `incident-${item.id}`;
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-3.5 flex items-start gap-3 transition-colors ${
                    selected
                      ? 'border-[var(--accent-ink)] bg-[var(--surface-subtle)]'
                      : 'border-[var(--border-rule)] bg-[var(--surface-paper)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleIncident(item.id)}
                    className="mt-1 h-4 w-4 accent-[var(--accent-ink)] shrink-0 cursor-pointer"
                  />
                  <label htmlFor={inputId} className="cursor-pointer flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                      {item.label}
                    </span>
                    <span className="block text-xs text-[var(--ink-muted)] mt-0.5">
                      {item.detail}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-display text-lg font-semibold text-[var(--ink-primary)]">
            2. When did it happen?
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {TIMEFRAMES.map((item) => {
              const selected = timeframe === item.id;
              return (
                <label
                  key={item.id}
                  className={`cursor-pointer min-h-11 inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm transition-colors ${
                    selected
                      ? 'border-[var(--accent-ink)] bg-[var(--accent-ink)] text-[var(--accent-ink-contrast)] font-medium'
                      : 'border-[var(--border-rule)] bg-[var(--surface-paper)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <input
                    type="radio"
                    name="timeframe"
                    value={item.id}
                    checked={selected}
                    onChange={() => setTimeframe(item.id)}
                    className="sr-only"
                  />
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-1.5">
          <label htmlFor={contextId} className="block text-sm font-semibold text-[var(--ink-primary)]">
            3. Optional context (never type passwords, full card numbers, or OTPs)
          </label>
          <textarea
            id={contextId}
            rows={2}
            maxLength={LIMITS.MAX_CONTEXT_CHARS}
            value={contextText}
            onChange={(e) => setContextText(e.target.value)}
            placeholder="e.g., Paid via UPI app to an unknown merchant name 15 minutes ago."
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
          />
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)] px-4 py-3 text-sm text-[var(--signal-danger)] flex items-start gap-2"
          >
            <AlertOctagon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => void handleGenerate()}
          disabled={loading}
          className="min-h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-ink)] hover:bg-[var(--accent-ink-hover)] text-[var(--accent-ink-contrast)] px-5 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Building containment checklist…</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              <span>Build my recovery checklist</span>
            </>
          )}
        </button>
      </section>

      {plan ? (
        <section
          aria-live="polite"
          aria-label="Personalized recovery checklist"
          className="notebook-paper rounded-xl p-5 sm:p-6 space-y-6"
        >
          <header className="space-y-1 border-b border-[var(--border-rule)] pb-4">
            <h2 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
              {plan.headline}
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">{plan.reassurance}</p>
            {plan.warningBanner ? (
              <p className="text-xs font-mono text-[var(--signal-caution)] pt-1">
                {plan.warningBanner}
              </p>
            ) : null}
          </header>

          <ol className="space-y-3">
            {plan.steps.map((step) => {
              const checked = Boolean(doneSteps[step.id]);
              const stepInputId = `recovery-step-${step.id}`;
              return (
                <li
                  key={step.id}
                  className={`rounded-lg border p-4 flex items-start gap-3 transition-colors ${
                    checked
                      ? 'border-[var(--signal-safe-border)] bg-[var(--signal-safe-bg)]'
                      : 'border-[var(--border-rule)] bg-[var(--surface-canvas)]'
                  }`}
                >
                  <input
                    id={stepInputId}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStep(step.id)}
                    className="mt-1 h-4 w-4 accent-[var(--signal-safe)] shrink-0 cursor-pointer"
                  />
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={stepInputId}
                        className={`text-sm font-semibold cursor-pointer ${
                          checked
                            ? 'line-through text-[var(--ink-muted)]'
                            : 'text-[var(--ink-primary)]'
                        }`}
                      >
                        {step.title}
                      </label>
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-mono ${PRIORITY_STYLES[step.priority]}`}
                      >
                        {PRIORITY_LABELS[step.priority]} · {step.timeframeLabel}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--ink-secondary)]">{step.detail}</p>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-rule)]">
            <div className="notebook-subtle rounded-lg p-4 space-y-2">
              <h3 className="text-sm font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--signal-safe)]" aria-hidden="true" />
                <span>Evidence to preserve before deleting</span>
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-[var(--ink-secondary)]">
                {plan.evidenceChecklist.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)] p-4 space-y-2">
              <h3 className="text-sm font-semibold text-[var(--signal-danger)]">
                Beware of recovery scammers
              </h3>
              <p className="text-sm text-[var(--ink-secondary)]">
                Ignore anyone on social media, WhatsApp, or email promising to recover lost funds
                for an upfront fee. Report only through {plan.reportingInfo.portalName} or your
                bank’s official fraud desk.
              </p>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
