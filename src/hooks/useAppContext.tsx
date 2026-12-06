import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { LIMITS, STORAGE_KEYS, UNDO_TIMEOUT_MS } from '@/config/constants.ts';
import { TRANSLATIONS, type UiStrings } from '@/config/content.ts';
import type {
  AppRoute,
  CountryCode,
  HistoryEntry,
  LanguageCode,
  ResolvedTheme,
  ScanAnalysisResult,
  ScanInputType,
} from '@/types/index.ts';
import { useLocalStorage } from './useLocalStorage.ts';
import { useTheme } from './useTheme.ts';

export type HealthStatus = 'checking' | 'connected' | 'unconfigured' | 'offline';

export interface ExternalSampleRequest {
  inputType: ScanInputType;
  content: string;
  nonce: number;
}

export interface AppContextValue {
  route: AppRoute;
  navigate: (target: AppRoute) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  country: CountryCode;
  setCountry: (country: CountryCode) => void;
  familyMode: boolean;
  toggleFamilyMode: () => void;
  resolvedTheme: ResolvedTheme;
  toggleTheme: () => void;
  t: UiStrings;
  healthStatus: HealthStatus;
  history: HistoryEntry[];
  activeResult: ScanAnalysisResult | null;
  activeOriginalInput: string;
  externalSampleRequest: ExternalSampleRequest | null;
  recordScanResult: (result: ScanAnalysisResult, originalInput: string) => void;
  openHistoryEntry: (entry: HistoryEntry) => void;
  deleteHistoryEntry: (id: string) => void;
  clearHistoryWithUndo: () => void;
  undoClearHistory: () => void;
  canUndoClear: boolean;
  scanExampleFromPlaybook: (exampleText: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readHashRoute(): AppRoute {
  if (typeof window === 'undefined') return 'scanner';
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (
    raw === 'recovery' ||
    raw === 'quiz' ||
    raw === 'trends' ||
    raw === 'playbook' ||
    raw === 'accessibility'
  ) {
    return raw;
  }
  return 'scanner';
}

/** Root application state provider preventing multi-level prop drilling across features. */
export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(readHashRoute);
  const [language, setLanguage] = useLocalStorage<LanguageCode>(STORAGE_KEYS.LANGUAGE, 'en');
  const [country, setCountry] = useLocalStorage<CountryCode>(STORAGE_KEYS.COUNTRY, 'IN');
  const [familyMode, setFamilyMode] = useLocalStorage<boolean>(STORAGE_KEYS.FAMILY_MODE, false);
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>(STORAGE_KEYS.HISTORY, []);
  const { resolvedTheme, toggleTheme } = useTheme();

  const [activeResult, setActiveResult] = useState<ScanAnalysisResult | null>(null);
  const [activeOriginalInput, setActiveOriginalInput] = useState('');
  const [externalSampleRequest, setExternalSampleRequest] =
    useState<ExternalSampleRequest | null>(null);
  const [healthStatus, setHealthStatus] = useState<HealthStatus>('checking');
  const [undoSnapshot, setUndoSnapshot] = useState<HistoryEntry[] | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const t = TRANSLATIONS[language] ?? TRANSLATIONS.en;

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const onHashChange = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);

    fetch('/api/health', { method: 'GET', signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return null;
        const data: unknown = await res.json().catch(() => null);
        if (
          typeof data === 'object' &&
          data !== null &&
          'ok' in data &&
          'configured' in data &&
          typeof (data as { ok: unknown }).ok === 'boolean' &&
          typeof (data as { configured: unknown }).configured === 'boolean'
        ) {
          return data as { ok: boolean; configured: boolean };
        }
        return null;
      })
      .then((res) => {
        if (!mounted) return;
        if (res?.ok && res.configured) setHealthStatus('connected');
        else if (res?.ok) setHealthStatus('unconfigured');
        else setHealthStatus('offline');
      })
      .catch(() => {
        if (mounted) setHealthStatus('offline');
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      mounted = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  const navigate = useCallback((target: AppRoute) => {
    setRoute(target);
    try {
      window.location.hash = `#${target}`;
    } catch {
      // Ignore restricted hash updates
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const toggleFamilyMode = useCallback(() => {
    setFamilyMode((prev) => !prev);
  }, [setFamilyMode]);

  const recordScanResult = useCallback(
    (result: ScanAnalysisResult, originalInput: string) => {
      setActiveResult(result);
      setActiveOriginalInput(originalInput);
      const entry: HistoryEntry = {
        id: result.id,
        timestamp: result.timestamp,
        inputType: result.inputType,
        snippet: originalInput.slice(0, LIMITS.SNIPPET_LENGTH) || result.analyzedTextSnippet,
        result,
      };
      setHistory((prev) => [entry, ...prev].slice(0, LIMITS.MAX_HISTORY_ITEMS));
    },
    [setHistory]
  );

  const openHistoryEntry = useCallback(
    (entry: HistoryEntry) => {
      setActiveResult(entry.result);
      setActiveOriginalInput(entry.snippet);
      navigate('scanner');
    },
    [navigate]
  );

  const deleteHistoryEntry = useCallback(
    (id: string) => {
      setHistory((prev) => prev.filter((item) => item.id !== id));
    },
    [setHistory]
  );

  const clearHistoryWithUndo = useCallback(() => {
    setUndoSnapshot(history);
    setHistory([]);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => {
      setUndoSnapshot(null);
      undoTimerRef.current = null;
    }, UNDO_TIMEOUT_MS);
  }, [history, setHistory]);

  const undoClearHistory = useCallback(() => {
    if (!undoSnapshot) return;
    setHistory(undoSnapshot);
    setUndoSnapshot(null);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, [undoSnapshot, setHistory]);

  const scanExampleFromPlaybook = useCallback(
    (exampleText: string) => {
      navigate('scanner');
      setExternalSampleRequest({
        inputType: 'text',
        content: exampleText,
        nonce: Date.now(),
      });
    },
    [navigate]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      language,
      setLanguage,
      country,
      setCountry,
      familyMode,
      toggleFamilyMode,
      resolvedTheme,
      toggleTheme,
      t,
      healthStatus,
      history,
      activeResult,
      activeOriginalInput,
      externalSampleRequest,
      recordScanResult,
      openHistoryEntry,
      deleteHistoryEntry,
      clearHistoryWithUndo,
      undoClearHistory,
      canUndoClear: undoSnapshot !== null && undoSnapshot.length > 0,
      scanExampleFromPlaybook,
    }),
    [
      route,
      navigate,
      language,
      setLanguage,
      country,
      setCountry,
      familyMode,
      toggleFamilyMode,
      resolvedTheme,
      toggleTheme,
      t,
      healthStatus,
      history,
      activeResult,
      activeOriginalInput,
      externalSampleRequest,
      recordScanResult,
      openHistoryEntry,
      deleteHistoryEntry,
      clearHistoryWithUndo,
      undoClearHistory,
      undoSnapshot,
      scanExampleFromPlaybook,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/** Hook returning shared ScamShield application context; throws if used outside AppProvider. */
export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider.');
  return ctx;
}
