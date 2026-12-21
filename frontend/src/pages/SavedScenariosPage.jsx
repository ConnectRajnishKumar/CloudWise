import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  PlusCircle,
  Search,
  Trash2,
  Pencil,
  ExternalLink,
  Copy,
  Database,
} from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import { deleteScenario } from '../services/api';
import PageHeader from '../components/PageHeader';
import Badge, {
  getServiceModelVariant,
  getDeploymentVariant,
} from '../components/Badge';
import EmptyState from '../components/EmptyState';
import {
  formatINR,
  formatDate,
  formatNumber,
  getApiErrorMessage,
} from '../utils/formatters';

export default function SavedScenariosPage() {
  const {
    scenarios,
    scenariosLoading,
    scenariosError,
    refreshScenarios,
    setActiveEvaluation,
    showToast,
  } = useCloudWise();

  const [query, setQuery] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  const filtered = scenarios.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name?.toLowerCase().includes(q) ||
      item.recommendation?.serviceModel?.toLowerCase().includes(q) ||
      item.deploymentModel?.toLowerCase().includes(q)
    );
  });

  const handleCopyLink = async (id) => {
    const shareUrl = `${window.location.origin}/scenario/${id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable scenario link copied.');
    } catch {
      showToast(shareUrl, 'success');
    }
  };

  const handleDelete = async (scenario) => {
    if (!window.confirm(`Delete "${scenario.name}" permanently from MongoDB?`)) {
      return;
    }
    setDeletingId(scenario._id);
    try {
      await deleteScenario(scenario._id);
      await refreshScenarios();
      showToast(`Deleted "${scenario.name}".`);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="cw-animate-in">
      <PageHeader
        title="Saved Scenarios"
        description="Manage workload scenarios stored in MongoDB Atlas. Every scenario has a unique shareable URL."
        actions={
          <Link
            to="/workload"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            New Scenario
          </Link>
        }
      />

      {scenariosError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-medium">Unable to fetch saved scenarios</p>
            <p className="mt-0.5 text-xs text-amber-700">{scenariosError}</p>
          </div>
        </div>
      )}

      {scenarios.length > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 sm:max-w-sm">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, model, or deployment…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>
      )}

      {scenariosLoading ? (
        <div className="cw-card p-10 text-center text-sm text-slate-500">
          Loading saved scenarios from MongoDB…
        </div>
      ) : scenarios.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No scenarios saved yet"
          description="Use New Workload and click 'Save Scenario to Database' to persist your first workload analysis in MongoDB Atlas."
          actionLabel="Create First Scenario"
          actionTo="/workload"
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching scenarios"
          description="Try a different search keyword."
          actionLabel="Clear Search"
          onAction={() => setQuery('')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((scenario) => (
            <div key={scenario._id} className="cw-card cw-card-hover p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    to={`/scenario/${scenario._id}`}
                    onClick={() => setActiveEvaluation(scenario)}
                    className="truncate text-base font-semibold text-slate-900 hover:text-blue-700"
                  >
                    {scenario.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Saved {formatDate(scenario.createdAt)} ·{' '}
                    {formatNumber(scenario.workloadInputs?.users)} users ·{' '}
                    {scenario.workloadInputs?.storageGB} GB storage
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                  <Badge
                    variant={getServiceModelVariant(
                      scenario.recommendation?.serviceModel
                    )}
                  >
                    {scenario.recommendation?.serviceModel}
                  </Badge>
                  <Badge
                    variant={getDeploymentVariant(scenario.deploymentModel)}
                  >
                    {scenario.deploymentModel}
                  </Badge>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                <div>
                  <p className="text-slate-500">Cheapest Monthly</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {formatINR(
                      scenario.costBreakdown?.cheapestOption?.totalMonthlyCost
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {scenario.costBreakdown?.cheapestOption?.name}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Elastic Scaling Cost</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {formatINR(
                      scenario.simulationResults?.summary?.elasticMonthlyCost
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {scenario.simulationResults?.summary?.slaBreachHours ?? 0} SLA breach hr(s)
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <Link
                  to={`/scenario/${scenario._id}`}
                  onClick={() => setActiveEvaluation(scenario)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View Scenario
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleCopyLink(scenario._id)}
                    title="Copy shareable link"
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <Link
                    to={`/workload?edit=${scenario._id}`}
                    title="Edit scenario"
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(scenario)}
                    disabled={deletingId === scenario._id}
                    title="Delete scenario"
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
