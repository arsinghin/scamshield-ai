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
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { redactSensitiveData } from '../../shared/privacy.ts';
import type {
  CountryCode,
  LanguageCode,
  ScanAnalysisResult,
  ScanInputType,
} from '../../shared/types.ts';
import { SAMPLE_PHISHING_EMAIL, SAMPLE_SCAMS, type SampleScam } from '../data/sampleScams.ts';
import type { UiStrings } from '../data/translations.ts';
import { analyzeContent, ApiError } from '../services/api.ts';
import { compressScreenshot, type CompressedImage } from '../utils/imageResize.ts';
import { ScanResultView } from './ScanResultView.tsx';

interface ScannerViewProps {
  language: LanguageCode;
  country: CountryCode;
  familyMode: boolean;
  onToggleFamilyMode: () => void;
  onScanComplete: (result: ScanAnalysisResult, originalInput: string) => void;
  onOpenRecovery: () => void;
  activeResult: ScanAnalysisResult | null;
  activeOriginalInput: string;
  externalSampleRequest?: { inputType: ScanInputType; content: string; nonce: number } | null;
  t: UiStrings;
}

const LOADING_STAGES = [
  'Inspecting URLs, domains & header structure…',
  'Running Privacy Shield & language pattern analysis…',
  'Verifying brand claims & generating safety guidance…',
];

export function ScannerView({
  language,
  country,
  familyMode,
  onToggleFamilyMode,
  onScanComplete,
  onOpenRecovery,
  activeResult,
  activeOriginalInput,
  externalSampleRequest,
  t,
}: ScannerViewProps) {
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
  const [errorState, setErrorState] = useState<{ message: string; isMissingKey?: boolean } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultAnchorRef = useRef<HTMLDivElement>(null);

  const redaction = useMemo(() => redactSensitiveData(content), [content]);

  useEffect(() => {
    if (!isLoading) {
      setLoadingStageIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingStageIndex((prev) => (prev + 1) % LOADING_STAGES.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [isLoading]);

  const executeScan = async (
    overrideType?: ScanInputType,
    overrideContent?: string
  ) => {
    const targetType = overrideType ?? inputType;
    const rawText = overrideContent ?? (targetType === 'screenshot' ? screenshotCaption : content);

    if (targetType === 'screenshot' && !screenshot) {
      setErrorState({ message: 'Please upload a screenshot image first.' });
      return;
    }
    if (targetType !== 'screenshot' && !rawText.trim()) {
      setErrorState({ message: 'Please paste a message, link, or email to analyze.' });
      return;
    }

    setErrorState(null);
    setIsLoading(true);

    const textToSend =
      privacyShieldOn && rawText.trim()
        ? redactSensitiveData(rawText).redactedText
        : rawText.trim();

    try {
      const result = await analyzeContent({
        inputType: targetType,
        content: textToSend,
        imageBase64: targetType === 'screenshot' ? screenshot?.base64 : undefined,
        imageMimeType: targetType === 'screenshot' ? screenshot?.mimeType : undefined,
        language,
        country,
        useSearchGrounding,
      });

      onScanComplete(result, rawText.trim());
      window.setTimeout(() => {
        resultAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'MISSING_API_KEY') {
        setErrorState({ message: t.serverNotConfiguredTitle, isMissingKey: true });
      } else {
        setErrorState({
          message: err instanceof Error ? err.message : 'Unable to complete analysis right now.',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Playbook "Scan this example" deep handoff
  useEffect(() => {
    if (!externalSampleRequest) return;
    setInputType(externalSampleRequest.inputType);
    setContent(externalSampleRequest.content);
    void executeScan(externalSampleRequest.inputType, externalSampleRequest.content);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSampleRequest?.nonce]);

  const handleSelectFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorState(null);
    try {
      const compressed = await compressScreenshot(file);
      setScreenshot(compressed);
    } catch (err) {
      setErrorState({
        message: err instanceof Error ? err.message : 'Could not process the screenshot.',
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

  const handleClear = () => {
    setContent('');
    setScreenshot(null);
    setScreenshotCaption('');
    setErrorState(null);
  };

  const tabs: Array<{ id: ScanInputType; label: string; Icon: typeof FileText }> = [
    { id: 'text', label: t.tabText, Icon: FileText },
    { id: 'url', label: t.tabUrl, Icon: Link2 },
    { id: 'screenshot', label: t.tabScreenshot, Icon: ImageIcon },
    { id: 'email', label: t.tabEmail, Icon: Mail },
  ];

  return (
    <div className="space-y-8">
      {/* Focused Hero */}
      <div className="max-w-3xl">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 leading-tight">
          {t.heroTitle}
        </h1>
        <p className="mt-3 text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed">
          {t.heroSubtitle}
        </p>
      </div>

      {/* Main Scanner Surface */}
      <section
        aria-label="Scam scanner input"
        className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
      >
        {/* Mode Tabs */}
        <div
          role="tablist"
          aria-label="Scan input type"
          className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-2"
        >
          {tabs.map(({ id, label, Icon }) => {
            const active = inputType === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setInputType(id);
                  setErrorState(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 border border-slate-200 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Input Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {inputType === 'url' && (
            <div className="space-y-2">
              <label htmlFor="url-scanner-input" className="sr-only">
                {t.tabUrl}
              </label>
              <input
                id="url-scanner-input"
                type="text"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void executeScan();
                }}
                placeholder={t.placeholderUrl}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3.5 font-mono text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Checks lookalike typosquatting, punycode/homoglyphs, IP hosts, URL shorteners, @ tricks, suspicious TLDs, and brand impersonation.
              </p>
            </div>
          )}

          {(inputType === 'text' || inputType === 'email') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="text-scanner-input" className="sr-only">
                  {inputType === 'email' ? t.tabEmail : t.tabText}
                </label>
                {inputType === 'email' && (
                  <button
                    type="button"
                    onClick={handleTryEmailSample}
                    className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    Load sample spoofed email with SPF/DKIM headers
                  </button>
                )}
              </div>
              <textarea
                id="text-scanner-input"
                rows={inputType === 'email' ? 8 : 6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={inputType === 'email' ? t.placeholderEmail : t.placeholderText}
                className={`w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 dark:focus:border-teal-400 focus:outline-none resize-y ${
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
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer ${
                    isDragging
                      ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-950/30'
                      : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-teal-500'
                  }`}
                >
                  <Upload className="w-8 h-8 text-slate-400 dark:text-slate-500 mb-3" aria-hidden="true" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t.uploadPrompt}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md">
                    {t.uploadSub}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-start gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
                  <img
                    src={screenshot.previewDataUrl}
                    alt="Uploaded screenshot preview"
                    className="w-full sm:w-44 h-36 object-contain rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Screenshot ready for multimodal inspection
                    </p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {screenshot.width}×{screenshot.height}px · {Math.round(screenshot.sizeBytes / 1024)} KB · {screenshot.mimeType}
                    </p>
                    <button
                      type="button"
                      onClick={() => setScreenshot(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove image</span>
                    </button>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              <input
                type="text"
                value={screenshotCaption}
                onChange={(e) => setScreenshotCaption(e.target.value)}
                placeholder="Optional context (e.g., 'Received from unknown number on WhatsApp claiming to be FedEx')"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
            </div>
          )}

          {/* Privacy Shield & Grounding Controls */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Lock
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    privacyShieldOn ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {t.privacyShieldTitle}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {privacyShieldOn ? t.privacyShieldActive : t.privacyShieldOff}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.privacyZeroStorage}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyShieldOn}
                    onChange={(e) => setPrivacyShieldOn(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600 cursor-pointer"
                  />
                  <span>Mask PII</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useSearchGrounding}
                    onChange={(e) => setUseSearchGrounding(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600 cursor-pointer"
                  />
                  <Globe className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  <span>{t.groundingLabel}</span>
                </label>
              </div>
            </div>

            {privacyShieldOn && redaction.totalMasked > 0 && inputType !== 'screenshot' && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-teal-700 dark:text-teal-400 font-medium tabular-nums">
                    Masked {redaction.totalMasked} sensitive item(s):{' '}
                    {redaction.items.map((i) => `${i.count} ${i.type}`).join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowRedactedPreview((v) => !v)}
                    className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 hover:underline cursor-pointer"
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
                  <pre className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words">
                    {redaction.redactedText}
                  </pre>
                )}
              </div>
            )}
          </div>

          {/* Primary Actions Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void executeScan()}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                  onClick={handleClear}
                  className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.clearButton}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenRecovery}
              className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.emergencyShortcut} →
            </button>
          </div>

          {/* One-click Realistic Sample Scams */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
              {t.tryExampleHeading}
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_SCAMS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleTrySample(sample)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-400 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Staged Loading State */}
      {isLoading && (
        <section
          role="status"
          aria-live="polite"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <Loader2 className="w-5 h-5 text-teal-600 dark:text-teal-400 animate-spin shrink-0" />
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {LOADING_STAGES[loadingStageIndex]}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {LOADING_STAGES.map((stage, i) => (
              <div
                key={stage}
                className={`rounded-lg border px-3.5 py-2.5 text-xs transition-colors ${
                  i <= loadingStageIndex
                    ? 'border-teal-500/50 bg-teal-50/60 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200 font-medium'
                    : 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500'
                }`}
              >
                0{i + 1}. {stage}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Friendly Error Banner (including Server Not Configured Yet) */}
      {errorState && !isLoading && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-5 text-red-950 dark:text-red-100"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 mt-0.5 text-red-600 dark:text-red-400 shrink-0" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold">
                {errorState.isMissingKey ? t.serverNotConfiguredTitle : 'Analysis could not be completed'}
              </h3>
              <p className="text-sm opacity-90">
                {errorState.isMissingKey ? t.serverNotConfiguredDesc : errorState.message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Result Display */}
      <div ref={resultAnchorRef}>
        {activeResult && !isLoading && (
          <ScanResultView
            result={activeResult}
            originalInput={activeOriginalInput}
            familyMode={familyMode}
            onToggleFamilyMode={onToggleFamilyMode}
            onOpenRecovery={onOpenRecovery}
            t={t}
          />
        )}
      </div>

      {/* Subtle Trust Explainer when no scan yet */}
      {!activeResult && !isLoading && !errorState && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <p className="text-xs font-mono text-slate-400 mb-1">01. Hybrid verification</p>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Instant rules + explainable AI
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Deterministic URL, domain, and header checks run immediately and fuse with multimodal AI analysis for consistent scores.
            </p>
          </div>
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <p className="text-xs font-mono text-slate-400 mb-1">02. Privacy by default</p>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Built-in PII redaction
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Phone numbers, cards, Aadhaar/SSN patterns, and OTPs are automatically masked before anything leaves your browser.
            </p>
          </div>
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <p className="text-xs font-mono text-slate-400 mb-1">03. Family protection</p>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Multilingual &amp; elder-ready
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Switch to English, Hindi, or Telugu, turn on large-print Family Mode, or send a one-tap WhatsApp warning to relatives.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
