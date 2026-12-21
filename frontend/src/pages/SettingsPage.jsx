import { RefreshCw, Server, Database, Info } from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import { getApiBaseUrl } from '../services/api';
import PageHeader from '../components/PageHeader';
import Badge from '../components/Badge';

export default function SettingsPage() {
  const {
    health,
    apiConnected,
    scenarios,
    scenariosError,
    loadConfigAndHealth,
    refreshScenarios,
  } = useCloudWise();

  const handleRefreshAll = () => {
    loadConfigAndHealth();
    refreshScenarios();
  };

  return (
    <div className="cw-animate-in space-y-6">
      <PageHeader
        title="Settings & System Status"
        description="Live backend connectivity, hackathon health metadata, and environment details."
        actions={
          <button
            type="button"
            onClick={handleRefreshAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Status
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="cw-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-5 w-5 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Backend API Health
              </h2>
            </div>
            <Badge variant={apiConnected ? 'emerald' : 'rose'}>
              {apiConnected ? 'Connected' : 'Offline'}
            </Badge>
          </div>
          <dl className="space-y-2.5 text-sm">
            {[
              { label: 'API Base URL', value: getApiBaseUrl() },
              { label: 'Project', value: health?.project || '—' },
              { label: 'Status', value: health?.status || '—' },
              { label: 'Roll Number', value: health?.roll_no || '—' },
              { label: 'Problem Statement', value: health?.problem ? `#${health.problem}` : '—' },
              { label: 'Git Commit', value: health?.commit || '—' },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5"
              >
                <dt className="text-xs font-medium text-slate-500">{row.label}</dt>
                <dd className="font-mono text-xs font-semibold text-slate-900">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="cw-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-600" />
              <h2 className="text-base font-semibold text-slate-900">
                MongoDB Atlas Persistence
              </h2>
            </div>
            <Badge variant={scenariosError ? 'amber' : 'emerald'}>
              {scenariosError ? 'Disconnected' : 'Connected'}
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            {scenariosError
              ? scenariosError
              : `Successfully connected. ${scenarios.length} scenario(s) stored in MongoDB Atlas.`}
          </p>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs text-blue-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <p>
              <strong>Academic Simulation Notice:</strong> All pricing uses fictional
              ABES Cloud rates for Fundamental Cloud Computing (25VA302). No real cloud
              billing occurs. Configure <code>VITE_API_BASE_URL</code> in{' '}
              <code>frontend/.env</code> when deploying to Vercel.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
