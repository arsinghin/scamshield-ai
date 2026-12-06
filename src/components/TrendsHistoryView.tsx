import { ArrowUpRight, BarChart3, Shield, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { HistoryEntry, Verdict } from '../../shared/types.ts';
import type { UiStrings } from '../data/translations.ts';

interface TrendsHistoryViewProps {
  history: HistoryEntry[];
  onOpenHistoryEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onGoToScanner: () => void;
  t: UiStrings;
}

const VERDICT_COLORS: Record<Verdict, string> = {
  Safe: '#16A34A',
  Suspicious: '#D97706',
  'Likely Scam': '#EA580C',
  Dangerous: '#DC2626',
};

export function TrendsHistoryView({
  history,
  onOpenHistoryEntry,
  onDeleteEntry,
  onClearAll,
  onGoToScanner,
  t,
}: TrendsHistoryViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const metrics = useMemo(() => {
    const total = history.length;
    const scamsCaught = history.filter((h) => h.result.riskScore >= 50).length;
    const avgRisk =
      total > 0
        ? Math.round(history.reduce((sum, h) => sum + h.result.riskScore, 0) / total)
        : 0;

    const typeCounts = new Map<string, number>();
    const verdictCounts = new Map<Verdict, number>([
      ['Dangerous', 0],
      ['Likely Scam', 0],
      ['Suspicious', 0],
      ['Safe', 0],
    ]);

    for (const item of history) {
      const label = item.result.scamType;
      typeCounts.set(label, (typeCounts.get(label) ?? 0) + 1);
      verdictCounts.set(item.result.verdict, (verdictCounts.get(item.result.verdict) ?? 0) + 1);
    }

    const scamTypeData = Array.from(typeCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);

    const verdictData = Array.from(verdictCounts.entries())
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value, color: VERDICT_COLORS[name] }));

    const topThreat = scamTypeData[0]?.name ?? 'None yet';

    return { total, scamsCaught, avgRisk, scamTypeData, verdictData, topThreat };
  }, [history]);

  if (history.length === 0) {
    return (
      <div className="space-y-6">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            {t.trendsTitle}
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.trendsSubtitle}
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-4">
          <BarChart3 className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              No scans saved on this device yet
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Run your first scan (or click any one-click example) to populate your private scam trends dashboard. Nothing ever leaves your browser storage.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToScanner}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Shield className="w-4 h-4" aria-hidden="true" />
            <span>Open Scanner</span>
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
            {t.trendsTitle}
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            {t.trendsSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-end">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear all history</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3 py-1.5 text-xs">
              <span className="font-medium text-red-900 dark:text-red-200">Erase all scans?</span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="font-bold text-red-700 dark:text-red-300 hover:underline cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total local scans</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {metrics.total}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Likely / Dangerous scams</p>
          <p className="mt-1 font-mono text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums">
            {metrics.scamsCaught}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Average risk score</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
            {metrics.avgRisk}
            <span className="text-sm font-normal text-slate-400">/100</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Most frequent pattern</p>
          <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-50 capitalize truncate">
            {metrics.topThreat}
          </p>
        </div>
      </section>

      {/* Recharts Scam Trends Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Scanned scam categories
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.scamTypeData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #334155',
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#0d9488" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Verdict distribution
          </h2>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.verdictData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {metrics.verdictData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #334155',
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {metrics.verdictData.map((d) => (
              <span key={d.name}>
                <strong style={{ color: d.color }}>{d.name}</strong>: {d.value}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Saved Local Scan History Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Recent scans ({history.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">Stored locally in your browser</span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {history.map((entry) => (
            <div
              key={entry.id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span
                    className="font-mono font-bold"
                    style={{ color: VERDICT_COLORS[entry.result.verdict] }}
                  >
                    {entry.result.riskScore}/100 · {entry.result.verdict}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{entry.result.scamType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(entry.timestamp).toLocaleString()}</span>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {entry.result.headline}
                </p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                  {entry.snippet}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenHistoryEntry(entry)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span>View report</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry.id)}
                  aria-label="Delete scan from local history"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
