import { Link } from 'react-router-dom';
import {
  IndianRupee,
  Trophy,
  TrendingDown,
  Layers,
  Clock,
  Activity,
  Printer,
} from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import Badge from '../components/Badge';
import EmptyState from '../components/EmptyState';
import CostComparisonChart from '../components/charts/CostComparisonChart';
import BreakEvenChart from '../components/charts/BreakEvenChart';
import { formatINR, formatPercent } from '../utils/formatters';

export default function CostComparisonPage() {
  const { activeEvaluation } = useCloudWise();
  const cost = activeEvaluation?.costBreakdown;

  if (!cost) {
    return (
      <div className="cw-animate-in">
        <PageHeader
          title="Monthly Cost Comparison"
          description="Detailed ABES Cloud rate breakdown comparing On-demand IaaS, Reserved IaaS, PaaS, SaaS, and On-premise."
        />
        <EmptyState
          icon={IndianRupee}
          title="No cost estimate available"
          description="Analyze a workload first to compare monthly compute, storage, data transfer, and total costs across all five models."
          actionLabel="Analyze a Workload"
          actionTo="/workload"
        />
      </div>
    );
  }

  const {
    options,
    cheapestOption,
    potentialSavings,
    selectedVm,
    optimalMixedIaas,
    breakEvenAnalysis,
  } = cost;

  return (
    <div className="cw-animate-in">
      <PageHeader
        title="Monthly Cost Comparison"
        description={`Fictional ABES Cloud estimate for "${activeEvaluation.name || activeEvaluation.workloadInputs?.name}" (720 billing hours / 30 days).`}
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Export PDF
            </button>
            <Link
              to="/simulator"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Activity className="h-3.5 w-3.5" />
              Open Auto Scaling Simulator
            </Link>
          </div>
        }
      />

      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cheapest Option"
          value={cheapestOption.name}
          subtitle={`${formatINR(cheapestOption.totalMonthlyCost)}/month`}
          icon={Trophy}
          accent="emerald"
        />
        <StatCard
          label="Max Potential Savings"
          value={formatINR(potentialSavings.amount)}
          subtitle={`${formatPercent(potentialSavings.percentage)} vs most expensive`}
          icon={TrendingDown}
          accent="blue"
        />
        <StatCard
          label="Selected IaaS VM"
          value={selectedVm.name.replace('IaaS VM ', '')}
          subtitle={`${selectedVm.vcpu} vCPU · ${selectedVm.ramGB} GB · ₹${selectedVm.hourlyRate}/hr`}
          icon={Layers}
          accent="navy"
        />
        <StatCard
          label="On-Prem Break-Even"
          value={
            breakEvenAnalysis?.breakEvenMonth
              ? `Month ${breakEvenAnalysis.breakEvenMonth}`
              : '> 48 Months'
          }
          subtitle="vs cheapest cloud option"
          icon={Clock}
          accent="amber"
        />
      </div>

      {/* Interactive Stacked Bar Chart */}
      <div className="cw-card mt-6 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Cost Comparison Chart
            </h2>
            <p className="text-xs text-slate-500">
              Hover any bar to inspect Compute, Storage, and Data Transfer components. ★ marks the cheapest option.
            </p>
          </div>
          <Badge variant="emerald">Cheapest: {cheapestOption.name}</Badge>
        </div>
        <CostComparisonChart options={options} height={330} />
      </div>

      {/* Detailed Pricing Comparison Table */}
      <div className="cw-card mt-6 overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            5-Model Cost Breakdown
          </h2>
          <p className="text-xs text-slate-500">
            All figures calculated on the CloudWise backend using central ABES Cloud rates.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Model</th>
                <th className="px-5 py-3">Compute</th>
                <th className="px-5 py-3">Storage</th>
                <th className="px-5 py-3">Transfer</th>
                <th className="px-5 py-3">Total / Month</th>
                <th className="px-5 py-3">Diff vs Cheapest</th>
                <th className="px-5 py-3 text-right">Savings %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {options.map((opt) => (
                <tr
                  key={opt.id}
                  className={
                    opt.isCheapest
                      ? 'bg-emerald-50/50'
                      : 'transition hover:bg-slate-50/70'
                  }
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {opt.name}
                      </span>
                      {opt.isCheapest && (
                        <Badge variant="emerald">Cheapest</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{opt.details}</p>
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-700">
                    {formatINR(opt.computeCost)}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {formatINR(opt.storageCost)}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {formatINR(opt.dataTransferCost)}
                  </td>
                  <td className="px-5 py-4 font-semibold text-slate-900">
                    {formatINR(opt.totalMonthlyCost)}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {opt.differenceFromCheapest === 0 ? (
                      <span className="text-xs font-medium text-emerald-700">
                        Best price
                      </span>
                    ) : (
                      `+${formatINR(opt.differenceFromCheapest)}`
                    )}
                  </td>
                  <td className="px-5 py-4 text-right font-medium text-blue-700">
                    {formatPercent(opt.percentageSavings)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bonus Insight Cards */}
      {optimalMixedIaas && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="cw-card p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Optimal Mixed IaaS Plan
              </h3>
              <Badge variant="blue">Bonus Optimizer</Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Combines discounted Reserved base capacity with On-demand burst instances
              for {optimalMixedIaas.vmName}.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Reserved Base</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {optimalMixedIaas.reservedInstances} instance(s)
                </p>
                <p className="text-xs text-slate-500">
                  {formatINR(optimalMixedIaas.reservedComputeCost)}/mo
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs text-slate-500">On-Demand Burst</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  Up to {optimalMixedIaas.maxOnDemandBurstInstances} instance(s)
                </p>
                <p className="text-xs text-slate-500">
                  {formatINR(optimalMixedIaas.onDemandComputeCost)}/mo
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-sm">
              <span className="font-medium text-blue-900">
                Mixed Total (incl. storage &amp; transfer)
              </span>
              <span className="font-semibold text-blue-900">
                {formatINR(optimalMixedIaas.totalMonthlyCost)}/mo
              </span>
            </div>
          </div>

          <div className="cw-card p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Break-Even Snapshot
              </h3>
              <Badge variant="amber">48-Month Horizon</Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Compares cumulative spend of On-Premise hardware (
              {formatINR(breakEvenAnalysis.oneTimeServerCost)} upfront +{' '}
              {formatINR(breakEvenAnalysis.onPremiseMonthlyRecurring)}/mo) against the
              cheapest cloud option ({formatINR(breakEvenAnalysis.cloudMonthlyTotal)}/mo).
            </p>
            <div className="mt-4">
              <BreakEvenChart breakEvenAnalysis={breakEvenAnalysis} />
              <p className="mt-2 text-xs text-slate-600">
                {breakEvenAnalysis.breakEvenMonth ? (
                  <>
                    On-premise hardware recovers its upfront cost in{' '}
                    <strong className="text-slate-900">
                      Month {breakEvenAnalysis.breakEvenMonth}
                    </strong>
                    .
                  </>
                ) : (
                  <>
                    Cloud remains cheaper than On-premise hardware across the entire{' '}
                    <strong className="text-slate-900">48-month horizon</strong>.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
