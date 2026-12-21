import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Copy,
  Pencil,
  Trash2,
  ArrowLeft,
  IndianRupee,
  Activity,
  Sparkles,
  AlertCircle,
  Loader2,
  Printer,
} from 'lucide-react';
import { getScenarioById, deleteScenario } from '../services/api';
import { useCloudWise } from '../hooks/useCloudWise';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import Badge, {
  getServiceModelVariant,
  getDeploymentVariant,
} from '../components/Badge';
import {
  formatINR,
  formatDate,
  formatNumber,
  getApiErrorMessage,
} from '../utils/formatters';

export default function ScenarioDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setActiveEvaluation, refreshScenarios, showToast } = useCloudWise();

  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getScenarioById(id)
      .then((data) => {
        if (cancelled) return;
        setScenario(data);
        setActiveEvaluation(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, setActiveEvaluation]);

  const handleCopy = async () => {
    const shareUrl = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable URL copied to clipboard.');
    } catch {
      showToast(shareUrl);
    }
  };

  const handleDelete = async () => {
    if (!scenario) return;
    if (!window.confirm(`Delete "${scenario.name}" permanently?`)) return;
    try {
      await deleteScenario(scenario._id);
      await refreshScenarios();
      showToast(`Deleted "${scenario.name}".`);
      navigate('/scenarios');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  if (loading) {
    return (
      <div className="cw-card flex items-center justify-center gap-2 p-16 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading saved scenario…
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="cw-card p-10 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">
          Scenario unavailable
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {error || 'This scenario could not be found.'}
        </p>
        <Link
          to="/scenarios"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Saved Scenarios
        </Link>
      </div>
    );
  }

  const inputs = scenario.workloadInputs;
  const rec = scenario.recommendation;
  const cost = scenario.costBreakdown;
  const sim = scenario.simulationResults;

  return (
    <div className="cw-animate-in">
      <div className="mb-3">
        <Link
          to="/scenarios"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Saved Scenarios
        </Link>
      </div>

      <PageHeader
        title={scenario.name}
        description={`Created ${formatDate(scenario.createdAt)} · Shareable URL: /scenario/${scenario._id}`}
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
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Link
            </button>
            <Link
              to={`/workload?edit=${scenario._id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Link>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <Badge variant={getServiceModelVariant(rec?.serviceModel)}>
          Service Model: {rec?.serviceModel}
        </Badge>
        <Badge variant={getDeploymentVariant(scenario.deploymentModel)}>
          Deployment: {scenario.deploymentModel}
        </Badge>
        <Badge variant="slate">{formatNumber(inputs?.users)} users</Badge>
        <Badge variant="slate">{inputs?.storageGB} GB storage</Badge>
        <Badge variant="slate">{inputs?.dataTransferGB} GB transfer/mo</Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cheapest Monthly Cost"
          value={formatINR(cost?.cheapestOption?.totalMonthlyCost)}
          subtitle={cost?.cheapestOption?.name}
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          label="Potential Savings"
          value={formatINR(cost?.potentialSavings?.amount)}
          subtitle={`${cost?.potentialSavings?.percentage}% vs highest`}
          icon={Sparkles}
          accent="blue"
        />
        <StatCard
          label="Elastic Monthly Cost"
          value={formatINR(sim?.summary?.elasticMonthlyCost)}
          subtitle={`Saves ${formatINR(sim?.summary?.moneySavedMonthly)} vs fixed`}
          icon={Activity}
          accent="navy"
        />
        <StatCard
          label="SLA Breach Hours"
          value={sim?.summary?.slaBreachHours ?? 0}
          subtitle={
            sim?.summary?.breachedHours?.length > 0
              ? sim.summary.breachedHours.join(', ')
              : 'No breach hours'
          }
          icon={Activity}
          accent={sim?.summary?.slaBreachHours > 0 ? 'rose' : 'emerald'}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cw-card p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Recommendation Explanation
          </h2>
          <p className="mt-1 text-xs text-slate-500">{rec?.summary}</p>
          <ul className="mt-4 space-y-2 text-sm text-slate-700">
            {[...(rec?.serviceReasoning || []), ...(rec?.deploymentReasoning || [])].map(
              (line, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
                  <span>{line}</span>
                </li>
              )
            )}
          </ul>
        </div>

        <div className="cw-card p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Monthly Cost Breakdown
          </h2>
          <div className="mt-4 space-y-2.5 text-sm">
            {cost?.options?.map((opt) => (
              <div
                key={opt.id}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 ${
                  opt.isCheapest ? 'bg-emerald-50 font-semibold text-emerald-900' : 'bg-slate-50 text-slate-700'
                }`}
              >
                <span>
                  {opt.name} {opt.isCheapest ? '★' : ''}
                </span>
                <span>{formatINR(opt.totalMonthlyCost)}/mo</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/costs"
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Detailed Cost Table
            </Link>
            <Link
              to="/simulator"
              className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              Inspect 24h Simulation
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
