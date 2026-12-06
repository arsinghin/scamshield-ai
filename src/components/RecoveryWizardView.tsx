import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ExternalLink,
  FileBadge,
  KeyRound,
  Link2,
  Loader2,
  PhoneCall,
  ShieldAlert,
  Smartphone,
  SmartphoneNfc,
} from 'lucide-react';
import { useState } from 'react';
import { COUNTRY_RESOURCES } from '../../shared/countryResources.ts';
import type {
  CountryCode,
  LanguageCode,
  RecoveryIncidentType,
  RecoveryPlanResponse,
} from '../../shared/types.ts';
import type { UiStrings } from '../data/translations.ts';
import { ApiError, generateRecoveryPlan } from '../services/api.ts';

interface RecoveryWizardViewProps {
  country: CountryCode;
  onChangeCountry: (country: CountryCode) => void;
  language: LanguageCode;
  t: UiStrings;
}

const INCIDENT_OPTIONS: Array<{
  id: RecoveryIncidentType;
  label: string;
  desc: string;
  Icon: typeof Link2;
}> = [
  {
    id: 'sent_money',
    label: 'Sent money (UPI / Card / Bank)',
    desc: 'Paid via UPI, debit/credit card, gift card, or crypto',
    Icon: Banknote,
  },
  {
    id: 'shared_otp',
    label: 'Shared an OTP or UPI PIN',
    desc: 'Read out a code, entered PIN, or shared CVV',
    Icon: SmartphoneNfc,
  },
  {
    id: 'entered_password',
    label: 'Entered password on a link',
    desc: 'Typed banking, email, or social login credentials',
    Icon: KeyRound,
  },
  {
    id: 'installed_app',
    label: 'Installed an app or APK',
    desc: 'Installed AnyDesk, TeamViewer, QuickSupport, or an unknown APK',
    Icon: Smartphone,
  },
  {
    id: 'shared_documents',
    label: 'Shared ID documents',
    desc: 'Sent Aadhaar, PAN, passport, driver’s license, or SSN',
    Icon: FileBadge,
  },
  {
    id: 'clicked_link',
    label: 'Clicked a suspicious link only',
    desc: 'Opened the website but did not type passwords or pay',
    Icon: Link2,
  },
];

const TIMEFRAMES: Array<{ id: 'just_now' | 'within_hour' | 'today' | 'earlier'; label: string }> = [
  { id: 'just_now', label: 'Just now (< 15 min)' },
  { id: 'within_hour', label: 'Within 1 hour' },
  { id: 'today', label: 'Earlier today' },
  { id: 'earlier', label: 'More than 24h ago' },
];

export function RecoveryWizardView({
  country,
  onChangeCountry,
  language,
  t,
}: RecoveryWizardViewProps) {
  const [selected, setSelected] = useState<RecoveryIncidentType[]>([]);
  const [timeframe, setTimeframe] = useState<'just_now' | 'within_hour' | 'today' | 'earlier'>('just_now');
  const [context, setContext] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [plan, setPlan] = useState<RecoveryPlanResponse | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<{ text: string; isMissingKey?: boolean } | null>(null);

  const bundle = COUNTRY_RESOURCES[country] ?? COUNTRY_RESOURCES.IN;

  const toggleIncident = (id: RecoveryIncidentType) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    if (selected.length === 0) {
      setErrorMsg({ text: 'Please select at least one thing that happened.' });
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);
    setCheckedSteps({});
    try {
      const response = await generateRecoveryPlan({
        incidents: selected,
        country,
        language,
        timeframe,
        context: context.trim() || undefined,
      });
      setPlan(response);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'MISSING_API_KEY') {
        setErrorMsg({ text: t.serverNotConfiguredTitle, isMissingKey: true });
      } else {
        setErrorMsg({
          text: err instanceof Error ? err.message : 'Unable to generate recovery plan.',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const priorityLabel = (p: 'immediate' | 'first_hour' | 'evidence_report') => {
    if (p === 'immediate') return 'Priority 1 · Do right now';
    if (p === 'first_hour') return 'Priority 2 · Next 60 minutes';
    return 'Priority 3 · Evidence & Official Report';
  };

  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
          {t.recoveryTitle}
        </h1>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          {t.recoverySubtitle}
        </p>
      </div>

      {/* Prominent Country Emergency Hotline Banner */}
      <section
        aria-label="Emergency cybercrime helpline"
        className="rounded-2xl border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 text-xs text-red-700 dark:text-red-300 font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Immediate Official Reporting · {bundle.countryName}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
              {bundle.hotlineLabel}: <span className="font-mono tabular-nums">{bundle.primaryHotline}</span>
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 max-w-2xl leading-relaxed">
              {bundle.instructions}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {bundle.emergencyPhoneHref && (
              <a
                href={bundle.emergencyPhoneHref}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Call {bundle.primaryHotline} Now</span>
              </a>
            )}
            <a
              href={bundle.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{bundle.portalName}</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-red-200/80 dark:border-red-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <span className="font-medium">Switch reporting country:</span>
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
              {(['IN', 'US', 'UK', 'GLOBAL'] as CountryCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeCountry(code)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    country === code
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {code === 'IN' ? 'India (1930)' : code === 'GLOBAL' ? 'Global' : code}
                </button>
              ))}
            </div>
          </div>

          {bundle.secondaryPortalUrl && (
            <a
              href={bundle.secondaryPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 dark:text-red-300 hover:underline"
            >
              <span>{bundle.secondaryPortalName}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </section>

      {/* Step-by-Step Incident Selector */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            01. What happened? (Select all that apply)
          </h3>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {INCIDENT_OPTIONS.map(({ id, label, desc, Icon }) => {
              const isSelected = selected.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleIncident(id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/60 dark:border-teal-500 dark:bg-teal-950/40'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <Icon
                      className={`w-4 h-4 ${
                        isSelected ? 'text-teal-700 dark:text-teal-400' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
              02. When did this happen?
            </h3>
            <div className="flex flex-wrap gap-2">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeframe(tf.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                    timeframe === tf.id
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="recovery-context-input"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2"
            >
              03. Optional details (do NOT enter passwords or OTPs)
            </label>
            <input
              id="recovery-context-input"
              type="text"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="e.g. Sent ₹10,000 via UPI on PhonePe, or installed AnyDesk on Android"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3.5 text-sm text-red-900 dark:text-red-200"
          >
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">{errorMsg.text}</p>
              {errorMsg.isMissingKey && <p className="text-xs mt-0.5">{t.serverNotConfiguredDesc}</p>}
            </div>
          </div>
        )}

        <div>
          <button
            type="button"
            disabled={isLoading || selected.length === 0}
            onClick={() => void handleGenerate()}
            className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{isLoading ? 'Building your prioritized recovery plan…' : 'Generate prioritized recovery plan'}</span>
          </button>
        </div>
      </section>

      {/* Generated Action Plan */}
      {plan && (
        <section
          aria-live="polite"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
        >
          {plan.warningBanner && (
            <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
              {plan.warningBanner}
            </div>
          )}

          <div className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-5">
            <p className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase tracking-wide">
              Urgency: {plan.urgencyLevel}
            </p>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50">{plan.headline}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{plan.reassurance}</p>
          </div>

          <div className="space-y-3">
            {plan.steps.map((step, index) => {
              const checked = Boolean(checkedSteps[step.id]);
              return (
                <label
                  key={step.id}
                  className="flex items-start gap-3.5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setCheckedSteps((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600 shrink-0 cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                      <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                        Step {index + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{priorityLabel(step.priority)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{step.timeframeLabel}</span>
                    </div>
                    <p
                      className={`text-base font-semibold ${
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>

          {plan.evidenceChecklist.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
                Evidence to collect before deleting anything
              </h3>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                {plan.evidenceChecklist.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
