import { useState } from 'react';
import { GitCompareArrows, Trophy, Loader2, AlertCircle } from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import { compareScenarios } from '../services/api';
import PageHeader from '../components/PageHeader';
import Badge, {
  getServiceModelVariant,
  getDeploymentVariant,
} from '../components/Badge';
import EmptyState from '../components/EmptyState';
import ScenarioCompareChart from '../components/charts/ScenarioCompareChart';
import { formatINR, formatPercent, getApiErrorMessage } from '../utils/formatters';

export default function CompareScenariosPage() {
  const { scenarios } = useCloudWise();
  const [idA, setIdA] = useState('');
  const [idB, setIdB] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleCompare = async () => {
    setError(null);
    if (!idA || !idB) {
      setError('Please select two scenarios to compare.');
      return;
    }
    if (idA === idB) {
      setError('Please select two different scenarios.');
      return;
    }
    setLoading(true);
    try {
      const data = await compareScenarios(idA, idB);
      setResult(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (scenarios.length < 2) {
    return (
      <div className="cw-animate-in">
        <PageHeader
          title="Compare Scenarios"
          description="Select any two saved MongoDB scenarios for a side-by-side comparison."
        />
        <EmptyState
          icon={GitCompareArrows}
          title="Save at least two scenarios"
          description={`You currently have ${scenarios.length} saved scenario(s). Save two or more workload scenarios in MongoDB Atlas to compare their costs and recommendations side by side.`}
          actionLabel="Create New Workload"
          actionTo="/workload"
        />
      </div>
    );
  }

  const m = result?.comparison?.metrics;
  const cmp = result?.comparison;

  const rows = m
    ? [
        { label: 'Number of Users', a: m.users.a, b: m.users.b },
        { label: 'Storage (GB)', a: `${m.storageGB.a} GB`, b: `${m.storageGB.b} GB` },
        {
          label: 'Outgoing Transfer (GB/mo)',
          a: `${m.dataTransferGB.a} GB`,
          b: `${m.dataTransferGB.b} GB`,
        },
        {
          label: 'Service Model',
          a: <Badge variant={getServiceModelVariant(m.serviceModel.a)}>{m.serviceModel.a}</Badge>,
          b: <Badge variant={getServiceModelVariant(m.serviceModel.b)}>{m.serviceModel.b}</Badge>,
        },
        {
          label: 'Deployment Model',
          a: <Badge variant={getDeploymentVariant(m.deploymentModel.a)}>{m.deploymentModel.a}</Badge>,
          b: <Badge variant={getDeploymentVariant(m.deploymentModel.b)}>{m.deploymentModel.b}</Badge>,
        },
        {
          label: 'Cheapest Option',
          a: m.cheapestOptionName.a,
          b: m.cheapestOptionName.b,
        },
        {
          label: 'Cheapest Monthly Cost',
          a: formatINR(m.cheapestMonthlyCost.a),
          b: formatINR(m.cheapestMonthlyCost.b),
          highlightLower: m.cheapestMonthlyCost.a !== m.cheapestMonthlyCost.b
            ? m.cheapestMonthlyCost.a < m.cheapestMonthlyCost.b
              ? 'a'
              : 'b'
            : null,
        },
        {
          label: 'Elastic Monthly Scaling Cost',
          a: formatINR(m.elasticMonthlyCost.a),
          b: formatINR(m.elasticMonthlyCost.b),
          highlightLower: m.elasticMonthlyCost.a !== m.elasticMonthlyCost.b
            ? m.elasticMonthlyCost.a < m.elasticMonthlyCost.b
              ? 'a'
              : 'b'
            : null,
        },
        {
          label: 'Potential Savings',
          a: formatINR(m.potentialSavings.a),
          b: formatINR(m.potentialSavings.b),
        },
        {
          label: 'SLA Breach Hours',
          a: `${m.slaBreachHours.a} hr(s)`,
          b: `${m.slaBreachHours.b} hr(s)`,
        },
      ]
    : [];

  return (
    <div className="cw-animate-in">
      <PageHeader
        title="Compare Scenarios"
        description="Side-by-side comparison powered by GET /api/scenarios/compare/:id1/:id2."
      />

      <div className="cw-card p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Scenario A
            </label>
            <select
              value={idA}
              onChange={(e) => setIdA(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
            >
              <option value="">Select first scenario…</option>
              {scenarios.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.recommendation?.serviceModel})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Scenario B
            </label>
            <select
              value={idB}
              onChange={(e) => setIdB(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
            >
              <option value="">Select second scenario…</option>
              {scenarios.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.recommendation?.serviceModel})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleCompare}
            disabled={loading}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <GitCompareArrows className="h-4 w-4" />
            )}
            Compare Now
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </div>

      {result && cmp && (
        <>
          <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-emerald-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
                  Cheaper Option
                </p>
                <p className="text-base font-semibold">
                  {cmp.cheaperScenarioName}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold">
                {formatINR(cmp.monthlyCostDifference)}/mo diff
              </p>
              <p className="text-xs text-emerald-700">
                {formatPercent(cmp.percentageDifference)} lower monthly cost
              </p>
            </div>
          </div>

          <div className="cw-card mt-6 p-6">
            <h2 className="mb-3 text-base font-semibold text-slate-900">
              Visual Cost Comparison
            </h2>
            <ScenarioCompareChart
              scenarioA={result.scenarioA}
              scenarioB={result.scenarioB}
              metrics={m}
            />
          </div>

          <div className="cw-card mt-6 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-5 py-3.5">Metric</th>
                    <th className="px-5 py-3.5">
                      {result.scenarioA.name}
                      {cmp.cheaperScenarioId === String(result.scenarioA._id) && (
                        <Badge variant="emerald" className="ml-2">
                          Cheaper
                        </Badge>
                      )}
                    </th>
                    <th className="px-5 py-3.5">
                      {result.scenarioB.name}
                      {cmp.cheaperScenarioId === String(result.scenarioB._id) && (
                        <Badge variant="emerald" className="ml-2">
                          Cheaper
                        </Badge>
                      )}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-medium text-slate-600">
                        {row.label}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-semibold ${
                          row.highlightLower === 'a'
                            ? 'text-emerald-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {row.a}
                      </td>
                      <td
                        className={`px-5 py-3.5 font-semibold ${
                          row.highlightLower === 'b'
                            ? 'text-emerald-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {row.b}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
