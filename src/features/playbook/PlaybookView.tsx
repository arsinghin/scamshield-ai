import { useId, useMemo, useState } from 'react';
import { BookOpen, Search, ShieldAlert } from 'lucide-react';
import { SCAM_PLAYBOOK } from '@/config/content.ts';
import { useAppContext } from '@/hooks/useAppContext.tsx';

/** Searchable reference guide covering 12 recurring digital scam archetypes with one-click scanning. */
export function PlaybookView() {
  const { t, scanExampleFromPlaybook } = useAppContext();
  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'Critical' | 'High'>('all');
  const searchId = useId();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SCAM_PLAYBOOK.filter((entry) => {
      if (severityFilter !== 'all' && entry.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.shortTagline.toLowerCase().includes(q) ||
        entry.scamType.toLowerCase().includes(q) ||
        entry.howItWorks.toLowerCase().includes(q) ||
        entry.warningSigns.some((w) => w.toLowerCase().includes(q))
      );
    });
  }, [query, severityFilter]);

  return (
    <div className="space-y-8">
      <header className="space-y-2 max-w-3xl">
        <p className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--accent-ink)]">
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reference index</span>
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--ink-primary)] leading-tight">
          {t.playbookTitle}
        </h1>
        <p className="text-base text-[var(--ink-secondary)]">{t.playbookSubtitle}</p>
      </header>

      <section
        aria-label="Filter scam playbook"
        className="notebook-paper rounded-xl p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between"
      >
        <div className="relative flex-1">
          <label htmlFor={searchId} className="sr-only">
            Search scam playbook entries
          </label>
          <Search
            className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by tactic, e.g. UPI, KYC, parcel, crypto, digital arrest…"
            className="w-full min-h-11 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] pl-9 pr-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
          />
        </div>

        <div className="flex items-center gap-2" role="group" aria-label="Filter by severity">
          {(['all', 'Critical', 'High'] as const).map((level) => {
            const active = severityFilter === level;
            return (
              <button
                key={level}
                type="button"
                aria-pressed={active}
                onClick={() => setSeverityFilter(level)}
                className={`min-h-11 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  active
                    ? 'border-[var(--accent-ink)] bg-[var(--accent-ink)] text-[var(--accent-ink-contrast)]'
                    : 'border-[var(--border-rule)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)]'
                }`}
              >
                {level === 'all' ? 'All patterns' : level}
              </button>
            );
          })}
        </div>
      </section>

      {filtered.length === 0 ? (
        <p className="notebook-paper rounded-xl p-6 text-sm text-[var(--ink-secondary)]">
          No scam patterns matched “{query}”. Try clearing the search filter.
        </p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="notebook-paper rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono text-[var(--ink-muted)]">{entry.scamType}</p>
                    <h2 className="font-display text-xl font-semibold text-[var(--ink-primary)] mt-0.5">
                      {entry.title}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 text-xs font-mono font-semibold ${
                      entry.severity === 'Critical'
                        ? 'border-[var(--signal-danger-border)] bg-[var(--signal-danger-bg)] text-[var(--signal-danger)]'
                        : 'border-[var(--border-strong)] bg-[var(--signal-caution-bg)] text-[var(--signal-caution)]'
                    }`}
                  >
                    {entry.severity}
                  </span>
                </header>

                <p className="text-sm text-[var(--ink-secondary)]">{entry.howItWorks}</p>

                <div className="space-y-1">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                    Tells to watch for
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[var(--ink-primary)]">
                    {entry.warningSigns.map((sign, idx) => (
                      <li key={idx}>{sign}</li>
                    ))}
                  </ul>
                </div>

                <blockquote className="notebook-subtle rounded-lg p-3 text-xs font-mono text-[var(--ink-secondary)] border-l-2 border-l-[var(--signal-danger)]">
                  “{entry.realStyleExample}”
                </blockquote>

                <div className="space-y-1">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                    How to stay safe
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[var(--ink-secondary)]">
                    {entry.preventionTips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--border-rule)]">
                <button
                  type="button"
                  onClick={() => scanExampleFromPlaybook(entry.realStyleExample)}
                  className="min-h-10 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Inspect this sample in Scanner</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
