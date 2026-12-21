import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { formatINR } from '../../utils/formatters';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((sum, entry) => sum + (Number(entry.value) || 0), 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg">
      <p className="mb-1.5 font-semibold text-slate-900">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium text-slate-900">{formatINR(entry.value)}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5 font-semibold text-slate-900">
        <span>Total / Month</span>
        <span>{formatINR(total)}</span>
      </div>
    </div>
  );
}

/**
 * Stacked bar chart comparing monthly Compute, Storage, and Data Transfer
 * across all 5 ABES Cloud options.
 */
export default function CostComparisonChart({ options = [], height = 320 }) {
  if (!options.length) return null;

  const data = options.map((opt) => ({
    name: opt.isCheapest ? `${opt.name} ★` : opt.name,
    Compute: opt.computeCost,
    Storage: opt.storageCost,
    'Data Transfer': opt.dataTransferCost,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val) =>
              val >= 1000 ? `₹${(val / 1000).toFixed(0)}k` : `₹${val}`
            }
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(37, 99, 235, 0.05)' }} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
          <Bar dataKey="Compute" stackId="cost" fill="#0f172a" radius={[0, 0, 0, 0]} maxBarSize={56} />
          <Bar dataKey="Storage" stackId="cost" fill="#2563eb" radius={[0, 0, 0, 0]} maxBarSize={56} />
          <Bar
            dataKey="Data Transfer"
            stackId="cost"
            fill="#60a5fa"
            radius={[6, 6, 0, 0]}
            maxBarSize={56}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
