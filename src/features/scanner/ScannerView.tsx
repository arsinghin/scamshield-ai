import {
  AlertTriangle,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  Lock,
  Mail,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import { LOADING_STAGE_INTERVAL_MS } from '@/config/constants.ts';
import { SAMPLE_PHISHING_EMAIL, SAMPLE_SCAMS, type SampleScam } from '@/config/content.ts';
import { useAppContext } from '@/hooks/useAppContext.tsx';
import { ApiRequestError } from '@/lib/errors.ts';
import type { CompressedImage } from '@/lib/imageResize.ts';
import { redactSensitiveData } from '@/lib/privacy.ts';
import type { ScanInputType } from '@/types/index.ts';

const ScanResultView = lazy(() =>
  import('./ScanResultView.tsx').then((m) => ({ default: m.ScanResultView }))
);

const TAB_ORDER: readonly ScanInputType[] = ['text', 'url', 'screenshot', 'email'];

/**
 * Primary 4-mode scam scanner implementing WAI-ARIA APG Tabs (arrow keys + roving tabindex),
 * visible bound labels, live status announcements, Privacy Shield PII redaction, and sticky mobile action bar.
 */
export default function ScannerView() {
  const {
    language,
    country,
    activeResult,
    activeOriginalInput,
    externalSampleRequest,
    recordScanResult,
    navigate,
    t,
  } = useAppContext();

  const [inputType, setInputType] = useState<ScanInputType>('text');
  const [content, setContent] = useState('');
  const [screenshot, setScreenshot] = useState<CompressedImage | null>(null);
  const [screenshotCaption, setScreenshotCaption] = useState('');
  const [privacyShieldOn, setPrivacyShieldOn] = useState(true);
  const [showRedactedPreview, setShowRedactedPreview] = useState(false);
  const [useSearchGrounding, setUseSearchGrounding] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStageIndex, setLoadingStageIndex] = useState(0);
  const [errorState, setErrorState] = useState<{ message: string; isMissingKey?: boolean } | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<Record<ScanInputType, HTMLButtonElement | null>>({
    text: null,
    url: null,
    screenshot: null,
    email: null,
  });

  const redaction = useMemo(() => redactSensitiveData(content), [content]);

  useEffect(() => {
    if (!isLoading) {
      setLoadingStageIndex(0);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setLoadingStageIndex((prev) => (prev + 1) % t.loadingStages.length);
    }, LOADING_STAGE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isLoading, t.loadingStages.length]);

  const executeScan = useCallback(
    async (overrideType?: ScanInputType, overrideContent?: string) => {
      const targetType = overrideType ?? inputType;
      const rawText =
        overrideContent ?? (targetType === 'screenshot' ? screenshotCaption : content);

      if (targetType === 'screenshot' && !screenshot) {
        setErrorState({ message: 'Select a screenshot image before running the examination.' });
        return;
      }
      if (targetType !== 'screenshot' && !rawText.trim()) {
        setErrorState({ message: 'Paste a message, link, or email before running the examination.' });
        return;
      }

      setErrorState(null);
      setIsLoading(true);

      const textToSend =
        privacyShieldOn && rawText.trim()
          ? redactSensitiveData(rawText).redactedText
          : rawText.trim();

      try {
        const { analyzeContent } = await import('@/services/api.ts');
        const isScreenshot = targetType === 'screenshot';
        const result = await analyzeContent({
          inputType: targetType,
          content: textToSend,
          imageBase64: isScreenshot ? screenshot?.base64 : undefined,
          imageMimeType: isScreenshot ? screenshot?.mimeType : undefined,
          language,
          country,
          useSearchGrounding,
        });
        recordScanResult(result, textToSend);
      } catch (err) {
        if (err instanceof ApiRequestError && err.code === 'MISSING_API_KEY') {
          setErrorState({ message: t.serverNotConfiguredTitle, isMissingKey: true });
        } else {
          setErrorState({
            message: err instanceof Error ? err.message : 'Unable to complete analysis right now.',
          });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [
      inputType,
      screenshotCaption,
      content,
      screenshot,
      privacyShieldOn,
      language,
      country,
      useSearchGrounding,
      recordScanResult,
      t.serverNotConfiguredTitle,
    ]
  );

  useEffect(() => {
    if (!externalSampleRequest) return;
    setInputType(externalSampleRequest.inputType);
    setContent(externalSampleRequest.content);
    void executeScan(externalSampleRequest.inputType, externalSampleRequest.content);
  }, [externalSampleRequest, executeScan]);

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, current: ScanInputType) => {
    const idx = TAB_ORDER.indexOf(current);
    let nextIdx: number;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TAB_ORDER.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TAB_ORDER.length - 1;
    else return;

    e.preventDefault();
    const nextTab = TAB_ORDER[nextIdx];
    if (!nextTab) return;
    setInputType(nextTab);
    setErrorState(null);
    tabRefs.current[nextTab]?.focus();
  };

  const handleSelectFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorState(null);
    try {
      const { compressScreenshot } = await import('@/lib/imageResize.ts');
      const compressed = await compressScreenshot(file);
      setScreenshot(compressed);
    } catch (err) {
      setErrorState({
        message: err instanceof Error ? err.message : 'Could not process that image.',
      });
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleSelectFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void handleSelectFile(e.dataTransfer.files?.[0]);
  };

  const handleTrySample = (sample: SampleScam) => {
    setInputType(sample.inputType);
    setContent(sample.content);
    void executeScan(sample.inputType, sample.content);
  };

  const handleTryEmailSample = () => {
    setInputType('email');
    setContent(SAMPLE_PHISHING_EMAIL);
    void executeScan('email', SAMPLE_PHISHING_EMAIL);
  };

  const tabs: ReadonlyArray<{ id: ScanInputType; label: string; Icon: typeof FileText }> = [
    { id: 'text', label: t.tabText, Icon: FileText },
    { id: 'url', label: t.tabUrl, Icon: Link2 },
    { id: 'screenshot', label: t.tabScreenshot, Icon: ImageIcon },
    { id: 'email', label: t.tabEmail, Icon: Mail },
  ];

  const inputErrorId = errorState ? 'scanner-error-message' : undefined;

  return (
    <div className="space-y-8 pb-20 sm:pb-0">
      {/* Asymmetric Notebook Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--ink-primary)] leading-tight">
            {t.heroTitle}
          </h1>
          <p className="mt-3 text-base text-[var(--ink-secondary)] leading-relaxed max-w-2xl">
            {t.heroSubtitle}
          </p>
        </div>
        <div className="lg:col-span-4 lg:text-right">
          <a
            href="#recovery"
            onClick={(e) => {
              e.preventDefault();
              navigate('recovery');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--signal-danger)] underline underline-offset-4"
          >
            <span>{t.emergencyShortcut}</span>
          </a>
        </div>
      </div>

      {/* Main Scanner Case Input */}
      <section aria-label="Evidence input" className="no-print rounded-xl notebook-paper overflow-hidden">
        {/* WAI-ARIA APG Tabs */}
        <div
          role="tablist"
          aria-label="Choose what to examine"
          className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] p-2"
        >
          {tabs.map(({ id, label, Icon }) => {
            const active = inputType === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[id] = el;
                }}
                id={`tab-${id}`}
                role="tab"
                type="button"
                aria-selected={active}
                aria-controls={`panel-${id}`}
                tabIndex={active ? 0 : -1}
                onKeyDown={(e) => handleTabKeyDown(e, id)}
                onClick={() => {
                  setInputType(id);
                  setErrorState(null);
                }}
                className={`inline-flex items-center gap-2 min-h-11 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-paper)] text-[var(--ink-primary)] border border-[var(--border-rule)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Panel */}
        <div
          id={`panel-${inputType}`}
          role="tabpanel"
          aria-labelledby={`tab-${inputType}`}
          className="p-5 sm:p-6 space-y-5"
        >
          {inputType === 'url' && (
            <div className="space-y-2">
              <label
                htmlFor="url-scanner-input"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                {t.labelUrl}
              </label>
              <input
                id="url-scanner-input"
                type="url"
                inputMode="url"
                autoComplete="off"
                value={content}
                aria-invalid={Boolean(errorState)}
                aria-describedby={inputErrorId ?? 'url-helper-text'}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void executeScan();
                }}
                placeholder={t.placeholderUrl}
                className="w-full min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-3 font-mono text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
              />
              <p id="url-helper-text" className="text-xs text-[var(--ink-muted)]">
                Checks lookalike typosquatting, Unicode homoglyphs, IP hosts, shorteners, “@” tricks, and misplaced brand names.
              </p>
            </div>
          )}

          {(inputType === 'text' || inputType === 'email') && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label
                  htmlFor="text-scanner-input"
                  className="text-sm font-semibold text-[var(--ink-primary)]"
                >
                  {inputType === 'email' ? t.labelEmail : t.labelText}
                </label>
                {inputType === 'email' && (
                  <button
                    type="button"
                    onClick={handleTryEmailSample}
                    className="text-xs font-semibold text-[var(--accent-ink)] underline underline-offset-2 cursor-pointer"
                  >
                    Load spoofed email example
                  </button>
                )}
              </div>
              <textarea
                id="text-scanner-input"
                rows={inputType === 'email' ? 8 : 5}
                value={content}
                aria-invalid={Boolean(errorState)}
                aria-describedby={inputErrorId}
                onChange={(e) => setContent(e.target.value)}
                placeholder={inputType === 'email' ? t.placeholderEmail : t.placeholderText}
                className={`w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] p-4 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] resize-y ${
                  inputType === 'email' ? 'font-mono text-xs leading-relaxed' : 'leading-relaxed'
                }`}
              />
            </div>
          )}

          {inputType === 'screenshot' && (
            <div className="space-y-4">
              {!screenshot ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                    isDragging
                      ? 'border-[var(--accent-ink)] bg-[var(--surface-subtle)]'
                      : 'border-[var(--border-strong)] bg-[var(--surface-subtle)]/60'
                  }`}
                >
                  <Upload className="w-7 h-7 text-[var(--ink-muted)] mb-2" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">{t.uploadPrompt}</p>
                  <p className="mt-1 text-xs text-[var(--ink-muted)] max-w-md">{t.uploadSub}</p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 min-h-11 px-4 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-paper)] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    Choose image file
                  </button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-start gap-4 rounded-xl notebook-subtle p-4">
                  <img
                    src={screenshot.previewDataUrl}
                    alt="Uploaded screenshot ready for scam analysis"
                    className="w-full sm:w-44 h-36 object-contain rounded-lg border border-[var(--border-rule)] bg-[var(--surface-paper)]"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">
                      Screenshot attached
                    </p>
                    <p className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">
                      {screenshot.width}×{screenshot.height}px ·{' '}
                      {Math.round(screenshot.sizeBytes / 1024)} KB · {screenshot.mimeType}
                    </p>
                    <button
                      type="button"
                      onClick={() => setScreenshot(null)}
                      className="inline-flex items-center gap-1.5 min-h-9 text-xs font-semibold text-[var(--signal-danger)] underline underline-offset-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove image</span>
                    </button>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                id="screenshot-file-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload screenshot image"
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="screenshot-caption-input"
                  className="block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Optional context (who sent this or where it appeared)
                </label>
                <input
                  id="screenshot-caption-input"
                  type="text"
                  value={screenshotCaption}
                  onChange={(e) => setScreenshotCaption(e.target.value)}
                  placeholder="e.g. Received on WhatsApp from an unknown number claiming to be FedEx"
                  className="w-full min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
                />
              </div>
            </div>
          )}

          {/* Privacy Shield & Web Verification Controls */}
          <fieldset className="rounded-lg notebook-subtle p-4 space-y-3">
            <legend className="sr-only">Privacy and verification options</legend>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Lock
                  className="w-4 h-4 mt-0.5 shrink-0 text-[var(--accent-ink)]"
                  aria-hidden="true"
                />
                <p className="text-xs text-[var(--ink-secondary)]">
                  <strong className="text-[var(--ink-primary)]">{t.privacyShieldTitle}:</strong>{' '}
                  {privacyShieldOn ? t.privacyShieldActive : t.privacyShieldOff}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <label
                  htmlFor="privacy-shield-toggle"
                  className="inline-flex items-center gap-2 min-h-9 text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
                >
                  <input
                    id="privacy-shield-toggle"
                    type="checkbox"
                    checked={privacyShieldOn}
                    onChange={(e) => setPrivacyShieldOn(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--accent-ink)] cursor-pointer"
                  />
                  <span>Mask PII</span>
                </label>

                <label
                  htmlFor="grounding-toggle"
                  className="inline-flex items-center gap-2 min-h-9 text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
                >
                  <input
                    id="grounding-toggle"
                    type="checkbox"
                    checked={useSearchGrounding}
                    onChange={(e) => setUseSearchGrounding(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--accent-ink)] cursor-pointer"
                  />
                  <Globe className="w-3.5 h-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                  <span>{t.groundingLabel}</span>
                </label>
              </div>
            </div>

            {privacyShieldOn && redaction.totalMasked > 0 && inputType !== 'screenshot' && (
              <div className="pt-2 border-t border-[var(--border-rule)] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--signal-safe)] font-semibold tabular-nums">
                    Masked {redaction.totalMasked} item(s):{' '}
                    {redaction.items.map((item) => `${item.count} ${item.type}`).join(' · ')}
                  </span>
                  <button
                    type="button"
                    aria-expanded={showRedactedPreview}
                    onClick={() => setShowRedactedPreview((v) => !v)}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)] underline underline-offset-2 cursor-pointer"
                  >
                    {showRedactedPreview ? (
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{showRedactedPreview ? 'Hide preview' : t.redactedPreviewLabel}</span>
                  </button>
                </div>

                {showRedactedPreview && (
                  <pre className="rounded-lg notebook-paper p-3 font-mono text-xs text-[var(--ink-secondary)] whitespace-pre-wrap break-words">
                    {redaction.redactedText}
                  </pre>
                )}
              </div>
            )}
          </fieldset>

          {/* Desktop Primary Action Row */}
          <div className="hidden sm:flex items-center gap-3">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void executeScan()}
              className="inline-flex items-center gap-2 min-h-11 px-6 py-2.5 rounded-lg bg-[var(--accent-ink)] hover:bg-[var(--accent-ink-hover)] disabled:opacity-60 text-[var(--accent-ink-contrast)] text-sm font-semibold transition-colors cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Shield className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{isLoading ? t.scanningLabel : t.scanButton}</span>
            </button>

            {(content || screenshot) && !isLoading && (
              <button
                type="button"
                onClick={() => {
                  setContent('');
                  setScreenshot(null);
                  setScreenshotCaption('');
                  setErrorState(null);
                }}
                className="min-h-11 px-4 py-2.5 rounded-lg border border-[var(--border-rule)] text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                {t.clearButton}
              </button>
            )}
          </div>

          {/* One-Click Sample Case Files */}
          <div className="pt-4 border-t border-[var(--border-rule)]">
            <p className="text-xs font-semibold text-[var(--ink-muted)] mb-2.5">
              {t.tryExampleHeading}
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_SCAMS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleTrySample(sample)}
                  className="min-h-9 px-3 py-1.5 rounded-lg border border-[var(--border-rule)] bg-[var(--surface-paper)] hover:border-[var(--accent-ink)] text-xs font-medium text-[var(--ink-primary)] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Sticky Action Bar (capped cleanly under 15% mobile height) */}
      <div className="no-print sm:hidden fixed bottom-0 inset-x-0 z-20 border-t border-[var(--border-rule)] bg-[var(--surface-paper)]/95 backdrop-blur-xs px-4 py-2.5 flex items-center gap-2">
        <button
          type="button"
          disabled={isLoading}
          onClick={() => void executeScan()}
          className="flex-1 inline-flex items-center justify-center gap-2 min-h-11 px-4 py-2.5 rounded-lg bg-[var(--accent-ink)] text-[var(--accent-ink-contrast)] text-sm font-semibold disabled:opacity-60 cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Shield className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{isLoading ? t.scanningLabel : t.scanButton}</span>
        </button>
        {(content || screenshot) && !isLoading && (
          <button
            type="button"
            onClick={() => {
              setContent('');
              setScreenshot(null);
              setScreenshotCaption('');
              setErrorState(null);
            }}
            className="min-h-11 px-3.5 py-2.5 rounded-lg border border-[var(--border-rule)] text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer"
          >
            {t.clearButton}
          </button>
        )}
      </div>

      {/* Accessible Live Loading State */}
      {isLoading && (
        <section
          role="status"
          aria-live="polite"
          className="rounded-xl notebook-paper p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-[var(--accent-ink)] animate-spin shrink-0" aria-hidden="true" />
            <p className="text-base font-semibold text-[var(--ink-primary)]">
              {t.loadingStages[loadingStageIndex]}
            </p>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {t.loadingStages.map((stage, i) => (
              <li
                key={stage}
                className={`rounded-lg border px-3.5 py-2.5 ${
                  i <= loadingStageIndex
                    ? 'border-[var(--accent-ink)] bg-[var(--surface-subtle)] text-[var(--ink-primary)] font-semibold'
                    : 'border-[var(--border-rule)] text-[var(--ink-muted)]'
                }`}
              >
                0{i + 1}. {stage}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Associated Error Alert */}
      {errorState && !isLoading && (
        <div
          id="scanner-error-message"
          role="alert"
          className="rounded-xl border border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)] p-5 text-[var(--ink-primary)]"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="w-5 h-5 mt-0.5 text-[var(--signal-danger)] shrink-0"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="text-sm font-bold">
                {errorState.isMissingKey ? t.serverNotConfiguredTitle : 'Examination stopped'}
              </h2>
              <p className="text-sm text-[var(--ink-secondary)]">
                {errorState.isMissingKey ? t.serverNotConfiguredDesc : errorState.message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Verdict View */}
      {activeResult && !isLoading && (
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="notebook-paper rounded-xl p-6 text-center text-sm text-[var(--ink-muted)]"
            >
              Preparing verdict report…
            </div>
          }
        >
          <ScanResultView result={activeResult} originalInput={activeOriginalInput} />
        </Suspense>
      )}
    </div>
  );
}
