import { lazy, Suspense } from 'react';
import { MotionConfig } from 'motion/react';
import { AppFooter } from '@/components/AppFooter.tsx';
import { AppHeader } from '@/components/AppHeader.tsx';
import { ErrorBoundary } from '@/components/ErrorBoundary.tsx';
import { AppProvider, useAppContext } from '@/hooks/useAppContext.tsx';

const ScannerView = lazy(() => import('@/features/scanner/ScannerView.tsx'));
const RecoveryWizardView = lazy(() =>
  import('@/features/recovery/RecoveryWizardView.tsx').then((m) => ({
    default: m.RecoveryWizardView,
  }))
);
const QuizSimulatorView = lazy(() =>
  import('@/features/training/QuizSimulatorView.tsx').then((m) => ({
    default: m.QuizSimulatorView,
  }))
);
const TrendsHistoryView = lazy(() =>
  import('@/features/history/TrendsHistoryView.tsx').then((m) => ({
    default: m.TrendsHistoryView,
  }))
);
const PlaybookView = lazy(() =>
  import('@/features/playbook/PlaybookView.tsx').then((m) => ({ default: m.PlaybookView }))
);
const AccessibilityStatementView = lazy(() =>
  import('@/features/accessibility/AccessibilityStatementView.tsx').then((m) => ({
    default: m.AccessibilityStatementView,
  }))
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="notebook-paper rounded-xl p-8 text-center text-sm text-[var(--ink-muted)]"
    >
      Loading view…
    </div>
  );
}

function AppShell() {
  const { route, t } = useAppContext();

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--accent-ink)] focus:text-[var(--accent-ink-contrast)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold"
      >
        {t.skipToContent}
      </a>

      <AppHeader />

      <main id="main" tabIndex={-1} className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <Suspense fallback={<RouteLoadingFallback />}>
          {route === 'scanner' && <ScannerView />}
          {route === 'recovery' && <RecoveryWizardView />}
          {route === 'quiz' && <QuizSimulatorView />}
          {route === 'trends' && <TrendsHistoryView />}
          {route === 'playbook' && <PlaybookView />}
          {route === 'accessibility' && <AccessibilityStatementView />}
        </Suspense>
      </main>

      <AppFooter />
    </div>
  );
}

/** Root ScamShield AI application wrapped in reduced-motion support, error boundary, and shared context. */
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AppProvider>
          <AppShell />
        </AppProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
