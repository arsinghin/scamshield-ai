import { ChevronDown, ChevronUp, Search, Shield } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SCAM_PLAYBOOK, type PlaybookEntry } from '../data/playbook.ts';
import type { UiStrings } from '../data/translations.ts';

interface PlaybookViewProps {
  onScanExample: (exampleText: string) => void;
  t: UiStrings;
}

export function PlaybookView({ onScanExample, t }: PlaybookViewProps) {
  const [query, setQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'Critical' | 'High'>('all');
  const [expandedId, setExpandedId] = useState<string>(SCAM_PLAYBOOK[0]?.id ?? '');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SCAM_PLAYBOOK.filter((entry) => {
      if (severityFilter !== 'all' && entry.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.scamType.toLowerCase().includes(q) ||
        entry.shortTagline.toLowerCase().includes(q) ||
        entry.howItWorks.toLowerCase().includes(q) ||
        entry.warningSigns.some((w) => w.toLowerCase().includes(q))
      );
    });
  }, [query, severityFilter]);

  const toggleExpand = (entry: PlaybookEntry) => {
    setExpandedId((prev) => (prev === entry.id ? '' : entry.id));
  };

  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
          {t.playbookTitle}
        </h1>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          {t.playbookSubtitle}
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scams (e.g. UPI, KYC, digital arrest, parcel, loan)…"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
          {(['all', 'Critical', 'High'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                severityFilter === sev
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {sev === 'all' ? `All (${SCAM_PLAYBOOK.length})` : `${sev} Risk`}
            </button>
          ))}
        </div>
      </div>

      {/* Playbook Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No scam types match “{query}”. Try searching for UPI, KYC, job, parcel, or crypto.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry, idx) => {
            const isOpen = expandedId === entry.id;
            return (
              <article
                key={entry.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleExpand(entry)}
                  className="w-full text-left px-5 py-4 flex items-start justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono">{String(idx + 1).padStart(2, '0')}.</span>
                      <span className="capitalize">{entry.scamType}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          entry.severity === 'Critical'
                            ? 'font-semibold text-red-600 dark:text-red-400'
                            : 'font-semibold text-amber-600 dark:text-amber-400'
                        }
                      >
                        {entry.severity} risk
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {entry.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{entry.shortTagline}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-5">
                    <div>
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        How it works
                      </h3>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {entry.howItWorks}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                          Warning signs
                        </h3>
                        <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                          {entry.warningSigns.map((sign, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-red-600 dark:text-red-400 font-bold">•</span>
                              <span>{sign}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                          How to stay safe
                        </h3>
                        <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                          {entry.preventionTips.map((tip, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="text-teal-600 dark:text-teal-400 font-bold">✓</span>
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                          Real-style example
                        </p>
                        <p className="font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                          “{entry.realStyleExample}”
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onScanExample(entry.realStyleExample)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Scan this example</span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
