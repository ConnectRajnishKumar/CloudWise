import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  TrendingDown,
  Server,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import { runSimulation } from '../services/api';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import {
  ScalingTrafficChart,
  ScalingInstancesChart,
  ScalingCostChart,
  ScalingUtilisationChart,
} from '../components/charts/ScalingCharts';
import {
  formatINR,
  formatPercent,
  getApiErrorMessage,
} from '../utils/formatters';

export default function SimulatorPage() {
  const { activeEvaluation, config, showToast } = useCloudWise();

  const [model, setModel] = useState('paas');
  const [vmSize, setVmSize] = useState('');
  const [simulation, setSimulation] = useState(
    activeEvaluation?.simulationResults || null
  );
  const [loading, setLoading] = useState(false);

  const hourlyRps = activeEvaluation?.workloadInputs?.hourlyRps || null;

  useEffect(() => {
    if (activeEvaluation?.simulationResults) {
      setSimulation(activeEvaluation.simulationResults);
      setModel(
        activeEvaluation.simulationResults.profile?.model === 'IaaS'
          ? 'iaas'
          : 'paas'
      );
    }
  }, [activeEvaluation]);

  const handleRerun = async (nextModel = model, nextVm = vmSize) => {
    if (!hourlyRps) return;
    setLoading(true);
    try {
      const result = await runSimulation({
        hourlyRps,
        model: nextModel,
        preferredVmSize: nextModel === 'iaas' && nextVm ? nextVm : null,
      });
      setSimulation(result);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  if (!hourlyRps || !simulation) {
    return (
      <div className="cw-animate-in">
        <PageHeader
          title="Auto Scaling Simulator"
          description="24-hour fixed vs elastic provisioning simulator with a 1-hour scale-up delay."
        />
        <EmptyState
          icon={Activity}
          title="No traffic curve loaded"
          description="Analyze a workload or open a saved scenario to simulate 24-hour auto-scaling, waste percentage, and SLA breach hours."
          actionLabel="Analyze a Workload"
          actionTo="/workload"
        />
      </div>
    );
  }

  const { profile, summary, parameters, hourlyData, explanation } = simulation;

  return (
    <div className="cw-animate-in">
      <PageHeader
        title="24-Hour Auto Scaling Simulator"
        description={`Profile: ${profile.name} · Target Utilisation: ${Math.round(parameters.targetUtilisation * 100)}% · Scale-Up Delay: ${parameters.scaleUpDelayHours} hr`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={model}
              onChange={(e) => {
                const next = e.target.value;
                setModel(next);
                handleRerun(next, vmSize);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="paas">PaaS (150 RPS / ₹6/hr)</option>
              <option value="iaas">IaaS Virtual Machine</option>
            </select>
            {model === 'iaas' && (
              <select
                value={vmSize}
                onChange={(e) => {
                  const next = e.target.value;
                  setVmSize(next);
                  handleRerun('iaas', next);
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="">Auto VM</option>
                <option value="small">Small (100 RPS)</option>
                <option value="medium">Medium (200 RPS)</option>
                <option value="large">Large (400 RPS)</option>
              </select>
            )}
            <button
              type="button"
              onClick={() => handleRerun()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Re-simulate
            </button>
          </div>
        }
      />

      {/* Explanation Callout */}
      <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50/70 px-5 py-4 text-sm text-blue-900">
        <p className="font-semibold">How the 1-hour scale-up delay works</p>
        <p className="mt-1 text-xs leading-relaxed text-blue-800">{explanation}</p>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Fixed Monthly Cost"
          value={formatINR(summary.fixedMonthlyCost)}
          subtitle={`${summary.peakInstances} peak inst × 24h × ${parameters.billingPeriodDays}d`}
          icon={Server}
          accent="navy"
        />
        <StatCard
          label="Elastic Monthly Cost"
          value={formatINR(summary.elasticMonthlyCost)}
          subtitle={`${summary.totalElasticInstanceHours} inst-hrs / day`}
          icon={Activity}
          accent="blue"
        />
        <StatCard
          label="Money Saved by Scaling"
          value={formatINR(summary.moneySavedMonthly)}
          subtitle={`${formatPercent(summary.savingsPercentage)} saved · ${formatPercent(summary.overProvisioningWastePct)} fixed waste`}
          icon={TrendingDown}
          accent="emerald"
        />
        <StatCard
          label="SLA Breach Hours"
          value={summary.slaBreachHours}
          subtitle={
            summary.breachedHours.length > 0
              ? `At: ${summary.breachedHours.join(', ')}`
              : 'No scale-up breaches'
          }
          icon={summary.slaBreachHours > 0 ? AlertTriangle : Clock}
          accent={summary.slaBreachHours > 0 ? 'rose' : 'emerald'}
        />
      </div>

      {/* Interactive 24-Hour Recharts Visualisations */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cw-card p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                24-Hour Traffic Curve
              </h2>
              <p className="text-xs text-slate-500">
                Red dots mark hours experiencing SLA breach during scale-up delay
              </p>
            </div>
            {summary.slaBreachHours > 0 && (
              <Badge variant="rose">{summary.slaBreachHours} breach hr(s)</Badge>
            )}
          </div>
          <ScalingTrafficChart hourlyData={hourlyData} />
        </div>

        <div className="cw-card p-6">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Fixed vs Elastic Instances
            </h2>
            <p className="text-xs text-slate-500">
              Compares peak-locked provisioning against 1-hour delayed elastic scaling
            </p>
          </div>
          <ScalingInstancesChart hourlyData={hourlyData} />
        </div>

        <div className="cw-card p-6">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Hourly Cost Comparison
            </h2>
            <p className="text-xs text-slate-500">
              Daily savings: {formatINR(summary.moneySavedDaily)} ({formatPercent(summary.savingsPercentage)})
            </p>
          </div>
          <ScalingCostChart hourlyData={hourlyData} />
        </div>

        <div className="cw-card p-6">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Hourly Utilisation vs Target
            </h2>
            <p className="text-xs text-slate-500">
              Utilisation spikes above {Math.round(parameters.targetUtilisation * 100)}% trigger scale-up requests
            </p>
          </div>
          <ScalingUtilisationChart
            hourlyData={hourlyData}
            targetUtilisation={parameters.targetUtilisation}
          />
        </div>
      </div>

      {/* Hourly Simulation Log Table */}
      <div className="cw-card mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              24-Hour Provisioning Table
            </h2>
            <p className="text-xs text-slate-500">
              Exact hour-by-hour demand, running capacity, cost, and SLA status
            </p>
          </div>
          {config?.systemParameters && (
            <Badge variant="blue">
              Min {config.systemParameters.minInstances} inst · {Math.round(config.systemParameters.targetUtilisation * 100)}% target
            </Badge>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50/70 font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Hour</th>
                <th className="px-4 py-3">Traffic (RPS)</th>
                <th className="px-4 py-3">Required</th>
                <th className="px-4 py-3">Available (Elastic)</th>
                <th className="px-4 py-3">Fixed</th>
                <th className="px-4 py-3">Elastic Cost</th>
                <th className="px-4 py-3">Fixed Cost</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hourlyData.map((row) => (
                <tr
                  key={row.hour}
                  className={row.isSlaBreach ? 'bg-rose-50/60' : 'hover:bg-slate-50/70'}
                >
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {row.label}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{row.rps}</td>
                  <td className="px-4 py-2.5 font-semibold text-slate-900">
                    {row.requiredInstances}
                  </td>
                  <td className="px-4 py-2.5 font-semibold text-blue-700">
                    {row.availableInstances}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {row.fixedInstances}
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">
                    {formatINR(row.elasticHourlyCost)}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {formatINR(row.fixedHourlyCost)}
                  </td>
                  <td className="px-4 py-2.5">
                    {row.isSlaBreach ? (
                      <Badge variant="rose">
                        SLA Breach (-{row.deficitInstances})
                      </Badge>
                    ) : row.scaleEvent === 'scaled_down' ? (
                      <Badge variant="amber">Scaled Down</Badge>
                    ) : (
                      <Badge variant="emerald">Healthy</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
