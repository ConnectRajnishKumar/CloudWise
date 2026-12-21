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

/**
 * Grouped bar chart comparing two saved scenarios side by side.
 */
export default function ScenarioCompareChart({ scenarioA, scenarioB, metrics }) {
  if (!scenarioA || !scenarioB || !metrics) return null;

  const data = [
    {
      metric: 'Cheapest Monthly',
      [scenarioA.name]: metrics.cheapestMonthlyCost.a,
      [scenarioB.name]: metrics.cheapestMonthlyCost.b,
    },
    {
      metric: 'Elastic Scaling / mo',
      [scenarioA.name]: metrics.elasticMonthlyCost.a,
      [scenarioB.name]: metrics.elasticMonthlyCost.b,
    },
    {
      metric: 'Potential Savings',
      [scenarioA.name]: metrics.potentialSavings.a,
      [scenarioB.name]: metrics.potentialSavings.b,
    },
  ];

  return (
    <div style={{ width: '100%', height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 8, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="metric"
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
          />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
            formatter={(val) => formatINR(val)}
          />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
          <Bar
            dataKey={scenarioA.name}
            fill="#0f172a"
            radius={[6, 6, 0, 0]}
            maxBarSize={44}
          />
          <Bar
            dataKey={scenarioB.name}
            fill="#2563eb"
            radius={[6, 6, 0, 0]}
            maxBarSize={44}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
