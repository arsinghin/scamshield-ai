import { lazy, Suspense, useMemo } from 'react';
import { BarChart3, Clock, ExternalLink, RotateCcw, Trash2 } from 'lucide-react';
import { useAppContext } from '@/hooks/useAppContext.tsx';
import type { Verdict } from '@/types/index.ts';
import type { ChartBucket } from './TrendsCharts.tsx';

const TrendsCharts = lazy(() => import('./TrendsCharts.tsx'));

const VERDICT_COLORS: Record<Verdict, string> = {
  Safe: '#15803d',
  Suspicious: '#b45309',
  'Likely Scam': '#c2410c',
  Dangerous: '#b91c1c',
};

/** Local browser scan history and trends view with non-destructive Undo when clearing all records. */
export function TrendsHistoryView() {
  const {
    history,
    t,
    openHistoryEntry,
    deleteHistoryEntry,
    clearHistoryWithUndo,
    undoClearHistory,
    canUndoClear,
    navigate,
  } = useAppContext();

  const stats = useMemo(() => {
    const total = history.length;
    const highRisk = history.filter(
      (h) => h.result.verdict === 'Likely Scam' || h.result.verdict === 'Dangerous'
    ).length;
    const avgRisk =
      total > 0 ? Math.round(history.reduce((sum, h) => sum + h.result.riskScore, 0) / total) : 0;

    const verdictCounts = new Map<Verdict, number>();
    const categoryCounts = new Map<string, number>();

    for (const item of history) {
      verdictCounts.set(item.result.verdict, (verdictCounts.get(item.result.verdict) ?? 0) + 1);
      categoryCounts.set(
        item.result.scamType,
        (categoryCounts.get(item.result.scamType) ?? 0) + 1
      );
    }

    const verdictData: ChartBucket[] = (
      ['Safe', 'Suspicious', 'Likely Scam', 'Dangerous'] as const
    )
      .map((name) => ({
        name,
        count: verdictCounts.get(name) ?? 0,
        color: VERDICT_COLORS[name],
      }))
      .filter((bucket) => bucket.count > 0);

    const categoryData: ChartBucket[] = [...categoryCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({
        name,
        count,
        color: '#1e3a5f',
      }));

    return { total, highRisk, avgRisk, verdictData, categoryData };
  }, [history]);

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--accent-ink)]">
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>On-device archive</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-primary)] leading-tight">
            {t.trendsTitle}
          </h1>
          <p className="text-base text-[var(--ink-secondary)]">{t.trendsSubtitle}</p>
        </div>

        {history.length > 0 ? (
          <button
            type="button"
            onClick={clearHistoryWithUndo}
            className="min-h-11 inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-paper)] hover:bg-[var(--signal-danger-bg)] hover:text-[var(--signal-danger)] hover:border-[var(--signal-danger-border)] px-3.5 py-2 text-sm font-medium text-[var(--ink-secondary)] cursor-pointer self-start"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Clear local history</span>
          </button>
        ) : null}
      </header>

      {canUndoClear ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-paper)] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm text-[var(--ink-primary)]">
            Local scan history cleared. You can restore it right now if that was accidental.
          </p>
          <button
            type="button"
            onClick={undoClearHistory}
            className="min-h-10 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-ink)] text-[var(--accent-ink-contrast)] px-3.5 py-1.5 text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>
        </div>
      ) : null}

      {history.length === 0 ? (
        <section className="notebook-paper rounded-xl p-8 text-center space-y-3">
          <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
            No scans recorded on this device yet
          </h2>
          <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
            Run a message, URL, email header, or screenshot through the Scanner and your recent
            verdicts will appear here automatically.
          </p>
          <button
            type="button"
            onClick={() => navigate('scanner')}
            className="min-h-11 inline-flex items-center justify-center rounded-lg bg-[var(--accent-ink)] hover:bg-[var(--accent-ink-hover)] text-[var(--accent-ink-contrast)] px-5 py-2 text-sm font-semibold cursor-pointer"
          >
            Open Scanner
          </button>
        </section>
      ) : (
        <>
          <section aria-label="Local scan summary" className="grid grid-cols-3 gap-3">
            <div className="notebook-paper rounded-xl p-4">
              <p className="text-xs font-mono uppercase text-[var(--ink-muted)]">Total scans</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                {stats.total}
              </p>
            </div>
            <div className="notebook-paper rounded-xl p-4">
              <p className="text-xs font-mono uppercase text-[var(--ink-muted)]">High-risk caught</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--signal-danger)]">
                {stats.highRisk}
              </p>
            </div>
            <div className="notebook-paper rounded-xl p-4">
              <p className="text-xs font-mono uppercase text-[var(--ink-muted)]">Average score</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                {stats.avgRisk}/100
              </p>
            </div>
          </section>

          <Suspense
            fallback={
              <div className="notebook-paper rounded-xl p-6 text-sm text-[var(--ink-muted)]">
                Loading trend charts…
              </div>
            }
          >
            <TrendsCharts verdictData={stats.verdictData} categoryData={stats.categoryData} />
          </Suspense>

          <section aria-label="Past scans" className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              Recent case log
            </h2>
            <ul className="space-y-3">
              {history.map((entry) => (
                <li
                  key={entry.id}
                  className="notebook-paper rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                      <span
                        className="font-semibold"
                        style={{ color: VERDICT_COLORS[entry.result.verdict] }}
                      >
                        {entry.result.verdict} ({entry.result.riskScore}/100)
                      </span>
                      <span className="text-[var(--ink-muted)]">·</span>
                      <span className="text-[var(--ink-secondary)]">{entry.result.scamType}</span>
                      <span className="text-[var(--ink-muted)]">·</span>
                      <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <time dateTime={entry.timestamp}>
                          {new Date(entry.timestamp).toLocaleString()}
                        </time>
                      </span>
                    </div>
                    <p className="text-sm text-[var(--ink-primary)] truncate">{entry.snippet}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openHistoryEntry(entry)}
                      className="min-h-10 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] hover:border-[var(--accent-ink)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-ink)] cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reopen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHistoryEntry(entry.id)}
                      aria-label={`Delete scan ${entry.result.scamType}`}
                      className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg border border-[var(--border-rule)] text-[var(--ink-muted)] hover:text-[var(--signal-danger)] hover:border-[var(--signal-danger-border)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
