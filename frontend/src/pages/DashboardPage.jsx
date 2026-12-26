import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Sparkles,
  IndianRupee,
  TrendingDown,
  PlusCircle,
  GitCompareArrows,
  BookOpen,
  ArrowRight,
  Database,
  Activity,
} from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import Badge, {
  getServiceModelVariant,
  getDeploymentVariant,
} from '../components/Badge';
import EmptyState from '../components/EmptyState';
import CostComparisonChart from '../components/charts/CostComparisonChart';
import {
  formatINR,
  formatDate,
  formatPercent,
  formatNumber,
} from '../utils/formatters';

export default function DashboardPage() {
  const {
    scenarios,
    scenariosLoading,
    scenariosError,
    activeEvaluation,
    setActiveEvaluation,
  } = useCloudWise();

  const current = activeEvaluation || scenarios[0] || null;
  const recentScenarios = scenarios.slice(0, 5);

  const cheapestOption = current?.costBreakdown?.cheapestOption || null;
  const savings = current?.costBreakdown?.potentialSavings || null;
  const rec = current?.recommendation || null;

  return (
    <div className="cw-animate-in">
      <PageHeader
        title="Cloud Advisory Dashboard"
        description="Overview of your cloud recommendations, monthly ABES Cloud estimates, and saved workload scenarios."
        actions={
          <Link
            to="/workload"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            <PlusCircle className="h-4 w-4" />
            Analyze Workload
          </Link>
        }
      />

      {/* Database status hint when Atlas URI is not yet configured */}
      {scenariosError && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium">Database persistence not connected</p>
            <p className="mt-0.5 text-xs text-amber-700">
              {scenariosError} You can still run instant estimates and auto-scaling
              simulations via <strong>New Workload</strong>.
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards — strictly real backend / DB data */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Saved Scenarios"
          value={scenariosLoading ? '…' : formatNumber(scenarios.length)}
          subtitle={
            scenarios.length === 0
              ? 'No scenarios stored in Atlas yet'
              : 'Persisted in MongoDB Atlas'
          }
          icon={FolderKanban}
          accent="navy"
        />
        <StatCard
          label="Recommended Model"
          value={rec ? rec.serviceModel : '—'}
          subtitle={
            rec ? `${rec.deploymentModel} (${rec.serviceRuleId})` : 'Evaluate a workload to see'
          }
          icon={Sparkles}
          accent="blue"
        />
        <StatCard
          label="Estimated Monthly Cost"
          value={cheapestOption ? formatINR(cheapestOption.totalMonthlyCost) : '—'}
          subtitle={
            cheapestOption
              ? `Cheapest: ${cheapestOption.name}`
              : 'Run an estimate to calculate'
          }
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          label="Potential Savings"
          value={savings ? formatINR(savings.amount) : '—'}
          subtitle={
            savings
              ? `${formatPercent(savings.percentage)} vs highest-cost option`
              : 'Compared across all 5 models'
          }
          icon={TrendingDown}
          accent="amber"
        />
      </div>

      {/* Main grid: Cost distribution summary + Quick actions */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="cw-card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Cloud Cost Distribution
              </h2>
              <p className="text-xs text-slate-500">
                {current
                  ? `Showing monthly estimates for "${current.name || current.workloadInputs?.name}"`
                  : 'Run a workload analysis to inspect cost distribution'}
              </p>
            </div>
            {current && (
              <Link
                to="/costs"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
              >
                Full breakdown
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {current?.costBreakdown?.options ? (
            <CostComparisonChart
              options={current.costBreakdown.options}
              height={290}
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-12 text-center">
              <Activity className="h-8 w-8 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                No active cost estimate yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Enter a workload profile to compare On-demand IaaS, Reserved IaaS,
                PaaS, SaaS, and On-premise using ABES Cloud rates.
              </p>
              <Link
                to="/workload"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                Start New Workload
              </Link>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="cw-card p-6">
          <h2 className="text-base font-semibold text-slate-900">Quick Actions</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Jump directly into CloudWise tools
          </p>
          <div className="mt-4 space-y-2.5">
            <Link
              to="/workload"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <PlusCircle className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">New Workload</p>
                  <p className="text-xs text-slate-500">Model traffic &amp; estimate cost</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              to="/simulator"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Activity className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Auto Scaling Simulator
                  </p>
                  <p className="text-xs text-slate-500">24h fixed vs elastic delay</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              to="/compare"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <GitCompareArrows className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Compare Scenarios
                  </p>
                  <p className="text-xs text-slate-500">Side-by-side DB comparison</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              to="/how-we-decide"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <BookOpen className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">How We Decide</p>
                  <p className="text-xs text-slate-500">Rules, formulas &amp; rates</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Scenarios */}
      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent Scenarios</h2>
          {scenarios.length > 0 && (
            <Link
              to="/scenarios"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
            >
              View all ({scenarios.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {scenariosLoading ? (
          <div className="cw-card p-8 text-center text-sm text-slate-500">
            Loading saved scenarios…
          </div>
        ) : recentScenarios.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No saved scenarios yet"
            description="Create a workload estimate and save it to MongoDB Atlas to track, compare, and share scenarios with a unique URL."
            actionLabel="Create First Workload"
            actionTo="/workload"
          />
        ) : (
          <div className="cw-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Scenario</th>
                    <th className="px-5 py-3">Service Model</th>
                    <th className="px-5 py-3">Deployment</th>
                    <th className="px-5 py-3">Cheapest Cost</th>
                    <th className="px-5 py-3">Created</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentScenarios.map((scenario) => (
                    <tr
                      key={scenario._id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{scenario.name}</p>
                        <p className="text-xs text-slate-500">
                          {formatNumber(scenario.workloadInputs?.users)} users ·{' '}
                          {scenario.workloadInputs?.storageGB} GB
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={getServiceModelVariant(
                            scenario.recommendation?.serviceModel
                          )}
                        >
                          {scenario.recommendation?.serviceModel}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          variant={getDeploymentVariant(scenario.deploymentModel)}
                        >
                          {scenario.deploymentModel}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {formatINR(
                          scenario.costBreakdown?.cheapestOption?.totalMonthlyCost
                        )}
                        <span className="text-xs font-normal text-slate-400">/mo</span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatDate(scenario.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/scenario/${scenario._id}`}
                          onClick={() => setActiveEvaluation(scenario)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 transition hover:bg-blue-50"
                        >
                          Open
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
