import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { formatINR } from '../../utils/formatters';

function BreakEvenTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold text-slate-900">Month {label}</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-slate-900">{formatINR(entry.value)}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Bonus cumulative cost chart showing when On-Premise hardware breaks even
 * against the cheapest cloud option over a 48-month horizon.
 */
export default function BreakEvenChart({ breakEvenAnalysis }) {
  if (!breakEvenAnalysis?.timeline?.length) return null;

  const { timeline, breakEvenMonth } = breakEvenAnalysis;

  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={timeline} margin={{ top: 10, right: 20, left: 8, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: '#475569' }}
            tickFormatter={(m) => `M${m}`}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val) =>
              val >= 100000
                ? `₹${(val / 100000).toFixed(1)}L`
                : `₹${(val / 1000).toFixed(0)}k`
            }
          />
          <Tooltip content={<BreakEvenTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
          {breakEvenMonth && (
            <ReferenceLine
              x={breakEvenMonth}
              stroke="#059669"
              strokeDasharray="4 4"
              label={{
                value: `Break-even M${breakEvenMonth}`,
                position: 'top',
                fill: '#059669',
                fontSize: 11,
                fontWeight: 600,
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="onPremiseCumulative"
            name="On-Premise Cumulative"
            stroke="#0f172a"
            strokeWidth={2.5}
            dot={{ r: 2.5 }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="cloudCumulative"
            name="Cheapest Cloud Cumulative"
            stroke="#2563eb"
            strokeWidth={2.5}
            dot={{ r: 2.5 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
