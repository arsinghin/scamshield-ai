import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface ChartBucket {
  name: string;
  count: number;
  color: string;
}

interface TrendsChartsProps {
  verdictData: readonly ChartBucket[];
  categoryData: readonly ChartBucket[];
}

/** Lazily loaded Recharts visualization bundle kept out of the initial page payload. */
export default function TrendsCharts({ verdictData, categoryData }: TrendsChartsProps) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <section className="notebook-paper rounded-xl p-5 space-y-3" aria-label="Verdict breakdown chart">
        <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
          Verdict distribution
        </h2>
        <div className="h-56 w-full" role="img" aria-label="Pie chart showing verdicts across local scans">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={[...verdictData]}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={78}
                paddingAngle={2}
              >
                {verdictData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="flex flex-wrap gap-3 text-xs text-[var(--ink-secondary)]">
          {verdictData.map((item) => (
            <li key={item.name} className="inline-flex items-center gap-1.5 font-mono">
              <span
                className="inline-block w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span>
                {item.name}: {item.count}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="notebook-paper rounded-xl p-5 space-y-3" aria-label="Top scam categories chart">
        <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
          Most frequent categories
        </h2>
        <div className="h-56 w-full" role="img" aria-label="Bar chart showing top scam categories scanned">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={[...categoryData]} layout="vertical" margin={{ left: 8, right: 16 }}>
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {categoryData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
