import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

/**
 * Live 24-hour traffic curve preview on the Workload Input form.
 */
export default function TrafficCurvePreview({ hourlyRps = [] }) {
  const data = hourlyRps.map((val, hour) => ({
    label: `${String(hour).padStart(2, '0')}:00`,
    rps: Number.isFinite(Number(val)) ? Math.max(0, Number(val)) : 0,
  }));

  return (
    <div style={{ width: '100%', height: 210 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="cwTrafficGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: '#64748b' }}
            interval={2}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #e2e8f0',
              fontSize: 12,
            }}
            formatter={(value) => [`${value} req/s`, 'Traffic']}
          />
          <Area
            type="monotone"
            dataKey="rps"
            stroke="#2563eb"
            strokeWidth={2.2}
            fill="url(#cwTrafficGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
