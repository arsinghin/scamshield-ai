import { GITHUB_LICENSE_URL } from '@/config/constants.ts';
import { useAppContext } from '@/hooks/useAppContext.tsx';

/**
 * Quiet investigator-notebook footer containing the single author credit, MIT license link,
 * Accessibility Statement link, single zero-storage privacy notice, and live /api/health status.
 */
export function AppFooter() {
  const { t, healthStatus, navigate } = useAppContext();

  const statusLabel =
    healthStatus === 'connected'
      ? t.backendConnected
      : healthStatus === 'unconfigured'
        ? t.backendUnconfigured
        : healthStatus === 'offline'
          ? t.backendOffline
          : 'Checking API…';

  const dotClass =
    healthStatus === 'connected'
      ? 'bg-[var(--signal-safe)]'
      : healthStatus === 'unconfigured'
        ? 'bg-[var(--signal-caution)]'
        : healthStatus === 'offline'
          ? 'bg-[var(--signal-danger)]'
          : 'bg-[var(--ink-muted)]';

  return (
    <footer className="no-print border-t border-[var(--border-rule)] bg-[var(--surface-paper)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-3 text-xs text-[var(--ink-muted)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p>
            © 2026 AR Singh. Released under the{' '}
            <a
              href={GITHUB_LICENSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 text-[var(--ink-primary)] hover:text-[var(--accent-ink)]"
            >
              MIT License
            </a>
            .
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href="#accessibility"
              onClick={(e) => {
                e.preventDefault();
                navigate('accessibility');
              }}
              className="underline underline-offset-2 text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            >
              {t.navAccessibility}
            </a>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5" role="status" aria-live="polite">
              <span className={`inline-block w-2 h-2 rounded-full ${dotClass}`} aria-hidden="true" />
              <span>{statusLabel}</span>
            </span>
          </div>
        </div>

        <p className="text-[var(--ink-muted)]">
          {t.footerPrivacyNote} {t.advisoryDisclaimer}
        </p>
      </div>
    </footer>
  );
}
