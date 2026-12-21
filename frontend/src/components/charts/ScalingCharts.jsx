import {
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { formatINR } from '../../utils/formatters';

function BreachDot({ cx, cy, payload }) {
  if (!payload?.isSlaBreach) return null;
  return (
    <circle
      cx={cx}
      cy={cy}
      r={5}
      fill="#e11d48"
      stroke="#ffffff"
      strokeWidth={2}
    />
  );
}

/**
 * 1. 24-Hour Traffic Curve with SLA breach markers.
 */
export function ScalingTrafficChart({ hourlyData = [] }) {
  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={hourlyData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="simRpsGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#64748b' }}
            interval={2}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
            formatter={(val, _name, item) => [
              `${val} req/s${item?.payload?.isSlaBreach ? ' (SLA Breach)' : ''}`,
              'Traffic',
            ]}
          />
          <Area
            type="monotone"
            dataKey="rps"
            name="Traffic (RPS)"
            stroke="#2563eb"
            strokeWidth={2.3}
            fill="url(#simRpsGrad)"
            dot={<BreachDot />}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * 2. Fixed vs Required vs Available (Elastic with 1-hour delay) Instances.
 */
export function ScalingInstancesChart({ hourlyData = [] }) {
  return (
    <div style={{ width: '100%', height: 290 }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={hourlyData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#64748b' }}
            interval={2}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
          <Bar
            dataKey="requiredInstances"
            name="Required Instances"
            fill="#cbd5e1"
            radius={[4, 4, 0, 0]}
            maxBarSize={20}
          />
          <Line
            type="stepAfter"
            dataKey="fixedInstances"
            name="Fixed (Peak) Instances"
            stroke="#0f172a"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
          />
          <Line
            type="stepAfter"
            dataKey="availableInstances"
            name="Elastic Available (1h delay)"
            stroke="#2563eb"
            strokeWidth={2.5}
            dot={<BreachDot />}
            activeDot={{ r: 5 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * 3. Hourly Cost Comparison: Fixed vs Elastic provisioning.
 */
export function ScalingCostChart({ hourlyData = [] }) {
  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={hourlyData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#64748b' }}
            interval={2}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `₹${v}`}
          />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
            formatter={(val, name) => [formatINR(val), name]}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
          <Bar
            dataKey="fixedHourlyCost"
            name="Fixed Cost / hr"
            fill="#94a3b8"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
          />
          <Bar
            dataKey="elasticHourlyCost"
            name="Elastic Cost / hr"
            fill="#059669"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * 4. Utilisation % & SLA Deficit indicators vs 70% Target Utilisation.
 */
export function ScalingUtilisationChart({ hourlyData = [], targetUtilisation = 0.7 }) {
  const targetPct = Math.round(targetUtilisation * 100);

  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={hourlyData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#64748b' }}
            interval={2}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickFormatter={(v) => `${v}%`}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
            formatter={(val, name) =>
              name === 'Utilisation %' ? [`${val}%`, name] : [`${val} inst`, name]
            }
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
          <ReferenceLine
            y={targetPct}
            stroke="#f59e0b"
            strokeDasharray="4 4"
            label={{
              value: `Target ${targetPct}%`,
              position: 'insideTopRight',
              fill: '#d97706',
              fontSize: 11,
              fontWeight: 600,
            }}
          />
          <Bar
            dataKey="utilisationPct"
            name="Utilisation %"
            fill="#0f172a"
            radius={[4, 4, 0, 0]}
            maxBarSize={18}
          />
          <Line
            type="monotone"
            dataKey="utilisationPct"
            legendType="none"
            stroke="transparent"
            dot={<BreachDot />}
            activeDot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
