import { Globe, Menu, Moon, Shield, Sun, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  CountryCode,
  HistoryEntry,
  LanguageCode,
  ScanAnalysisResult,
  ScanInputType,
} from '../shared/types.ts';
import { PlaybookView } from './components/PlaybookView.tsx';
import { QuizSimulatorView } from './components/QuizSimulatorView.tsx';
import { RecoveryWizardView } from './components/RecoveryWizardView.tsx';
import { ScannerView } from './components/ScannerView.tsx';
import { TrendsHistoryView } from './components/TrendsHistoryView.tsx';
import { TRANSLATIONS } from './data/translations.ts';
import { useLocalStorage } from './hooks/useLocalStorage.ts';
import { checkBackendHealth } from './services/api.ts';

type AppRoute = 'scanner' | 'recovery' | 'quiz' | 'trends' | 'playbook';

function readHashRoute(): AppRoute {
  if (typeof window === 'undefined') return 'scanner';
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (raw === 'recovery' || raw === 'quiz' || raw === 'trends' || raw === 'playbook') {
    return raw;
  }
  return 'scanner';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('scanner');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [language, setLanguage] = useLocalStorage<LanguageCode>('scamshield_lang_v1', 'en');
  const [country, setCountry] = useLocalStorage<CountryCode>('scamshield_country_v1', 'IN');
  const [familyMode, setFamilyMode] = useLocalStorage<boolean>('scamshield_family_mode_v1', false);
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>('scamshield_theme_v1', 'light');
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>('scamshield_history_v1', []);

  const [activeResult, setActiveResult] = useState<ScanAnalysisResult | null>(null);
  const [activeOriginalInput, setActiveOriginalInput] = useState('');
  const [externalSampleRequest, setExternalSampleRequest] = useState<{
    inputType: ScanInputType;
    content: string;
    nonce: number;
  } | null>(null);

  const [healthStatus, setHealthStatus] = useState<'checking' | 'connected' | 'unconfigured' | 'offline'>(
    'checking'
  );

  const t = TRANSLATIONS[language] ?? TRANSLATIONS.en;

  // Sync hash navigation so deep links never 404 on Vercel
  useEffect(() => {
    setRoute(readHashRoute());
    const onHashChange = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (target: AppRoute) => {
    setRoute(target);
    setMobileMenuOpen(false);
    try {
      window.location.hash = `#${target}`;
    } catch {
      // Ignore restricted history mutations
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Verify backend health on mount
  useEffect(() => {
    let active = true;
    checkBackendHealth()
      .then((res) => {
        if (!active) return;
        if (res.ok && res.configured) {
          setHealthStatus('connected');
        } else if (res.ok && !res.configured) {
          setHealthStatus('unconfigured');
        } else {
          setHealthStatus('offline');
        }
      })
      .catch(() => {
        if (active) setHealthStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleScanComplete = (result: ScanAnalysisResult, originalInput: string) => {
    setActiveResult(result);
    setActiveOriginalInput(originalInput);
    const entry: HistoryEntry = {
      id: result.id,
      timestamp: result.timestamp,
      inputType: result.inputType,
      snippet: originalInput.slice(0, 140) || result.analyzedTextSnippet,
      result,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 40));
  };

  const handleOpenHistoryEntry = (entry: HistoryEntry) => {
    setActiveResult(entry.result);
    setActiveOriginalInput(entry.snippet);
    navigate('scanner');
  };

  const handleScanPlaybookExample = (exampleText: string) => {
    navigate('scanner');
    setExternalSampleRequest({
      inputType: 'text',
      content: exampleText,
      nonce: Date.now(),
    });
  };

  const navItems: Array<{ id: AppRoute; label: string }> = [
    { id: 'scanner', label: t.navScanner },
    { id: 'recovery', label: t.navRecovery },
    { id: 'quiz', label: t.navQuiz },
    { id: 'trends', label: t.navTrends },
    { id: 'playbook', label: t.navPlaybook },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Skip to content link for keyboard/screen-reader accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-teal-700 focus:text-white focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Top Navigation Bar: Clean 3-zone contract */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('scanner')}
            className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 dark:bg-teal-600 text-teal-400 dark:text-white">
              <Shield className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>{t.brand}</span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'border-teal-600 text-slate-900 dark:border-teal-400 dark:text-slate-50 font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action CTA (plus mobile menu button on small viewports) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('recovery')}
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.navEmergencyCta}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-1"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  route === item.id
                    ? 'bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-50 font-semibold'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Slim Workspace Preferences Strip (Language, Country, Family Mode, Theme) */}
      <div className="no-print border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-100/60 dark:bg-slate-900/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {/* Language Switcher */}
            <div className="inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <label htmlFor="lang-select" className="sr-only">
                Language
              </label>
              <select
                id="lang-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="bg-transparent font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="en" className="bg-white dark:bg-slate-900">English</option>
                <option value="hi" className="bg-white dark:bg-slate-900">हिन्दी (Hindi)</option>
                <option value="te" className="bg-white dark:bg-slate-900">తెలుగు (Telugu)</option>
              </select>
            </div>

            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>

            {/* Country Reporting Selector */}
            <div className="inline-flex items-center gap-1.5">
              <label htmlFor="country-select" className="text-slate-500 dark:text-slate-400">
                Region:
              </label>
              <select
                id="country-select"
                value={country}
                onChange={(e) => setCountry(e.target.value as CountryCode)}
                className="bg-transparent font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="IN" className="bg-white dark:bg-slate-900">India (1930)</option>
                <option value="US" className="bg-white dark:bg-slate-900">United States</option>
                <option value="UK" className="bg-white dark:bg-slate-900">United Kingdom (159)</option>
                <option value="GLOBAL" className="bg-white dark:bg-slate-900">Global / Other</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Family Mode Toggle */}
            <button
              type="button"
              role="switch"
              aria-checked={familyMode}
              onClick={() => setFamilyMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                familyMode
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
              title={t.familyModeActiveHint}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.familyModeLabel}: {familyMode ? 'ON' : 'OFF'}</span>
            </button>

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {route === 'scanner' && (
          <ScannerView
            language={language}
            country={country}
            familyMode={familyMode}
            onToggleFamilyMode={() => setFamilyMode((prev) => !prev)}
            onScanComplete={handleScanComplete}
            onOpenRecovery={() => navigate('recovery')}
            activeResult={activeResult}
            activeOriginalInput={activeOriginalInput}
            externalSampleRequest={externalSampleRequest}
            t={t}
          />
        )}

        {route === 'recovery' && (
          <RecoveryWizardView
            country={country}
            onChangeCountry={setCountry}
            language={language}
            t={t}
          />
        )}

        {route === 'quiz' && <QuizSimulatorView language={language} t={t} />}

        {route === 'trends' && (
          <TrendsHistoryView
            history={history}
            onOpenHistoryEntry={handleOpenHistoryEntry}
            onDeleteEntry={(id) => setHistory((prev) => prev.filter((item) => item.id !== id))}
            onClearAll={() => setHistory([])}
            onGoToScanner={() => navigate('scanner')}
            t={t}
          />
        )}

        {route === 'playbook' && (
          <PlaybookView onScanExample={handleScanPlaybookExample} t={t} />
        )}
      </main>

      {/* Quiet Footer with live /api/health indicator */}
      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-slate-700 dark:text-slate-300">ScamShield AI</span>
            <span aria-hidden="true">·</span>
            <span>{t.privacyZeroStorage}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0" aria-live="polite">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                healthStatus === 'connected'
                  ? 'bg-emerald-500'
                  : healthStatus === 'unconfigured'
                    ? 'bg-amber-500'
                    : healthStatus === 'offline'
                      ? 'bg-red-500'
                      : 'bg-slate-400'
              }`}
              aria-hidden="true"
            />
            <span>
              {healthStatus === 'connected'
                ? t.backendConnected
                : healthStatus === 'unconfigured'
                  ? t.backendUnconfigured
                  : healthStatus === 'offline'
                    ? t.backendOffline
                    : 'Checking backend…'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
