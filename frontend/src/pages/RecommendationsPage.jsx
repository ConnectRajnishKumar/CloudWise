import { Link } from 'react-router-dom';
import {
  Sparkles,
  Server,
  Globe,
  CheckCircle2,
  ArrowRight,
  Activity,
  IndianRupee,
} from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import PageHeader from '../components/PageHeader';
import Badge, {
  getServiceModelVariant,
  getDeploymentVariant,
} from '../components/Badge';
import EmptyState from '../components/EmptyState';
import { formatINR, formatNumber } from '../utils/formatters';

export default function RecommendationsPage() {
  const { activeEvaluation } = useCloudWise();

  if (!activeEvaluation?.recommendation) {
    return (
      <div className="cw-animate-in">
        <PageHeader
          title="Recommendations"
          description="Transparent service model and deployment model advice evaluated from your workload requirements."
        />
        <EmptyState
          icon={Sparkles}
          title="No workload evaluated yet"
          description="Submit a workload profile to see your recommended cloud service model, deployment architecture, and rule-based explanation."
          actionLabel="Analyze a Workload"
          actionTo="/workload"
        />
      </div>
    );
  }

  const rec = activeEvaluation.recommendation;
  const inputs = activeEvaluation.workloadInputs;
  const cheapest = activeEvaluation.costBreakdown?.cheapestOption;

  return (
    <div className="cw-animate-in">
      <PageHeader
        title="Cloud Recommendations"
        description={rec.summary}
        actions={
          <>
            <Link
              to="/costs"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              Cost Breakdown
            </Link>
            <Link
              to="/simulator"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              <Activity className="h-3.5 w-3.5" />
              Simulate Scaling
            </Link>
          </>
        }
      />

      {/* Primary Recommendation Hero Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="cw-card overflow-hidden">
          <div className="bg-gradient-to-br from-slate-900 to-blue-800 px-6 py-5 text-white">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-blue-200">
                <Server className="h-3.5 w-3.5" />
                Recommended Service Model
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium">
                Rule {rec.serviceRuleId}
              </span>
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight">
              {rec.serviceModel}
            </p>
            <p className="mt-0.5 text-sm text-blue-100">{rec.serviceModelLabel}</p>
          </div>
          <div className="p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Why we chose {rec.serviceModel}
            </p>
            <ul className="mt-3 space-y-2.5">
              {rec.serviceReasoning.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="cw-card overflow-hidden">
          <div className="bg-gradient-to-br from-blue-700 to-slate-900 px-6 py-5 text-white">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-blue-200">
                <Globe className="h-3.5 w-3.5" />
                Recommended Deployment Model
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium">
                Rule {rec.deploymentRuleId}
              </span>
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight">
              {rec.deploymentModel}
            </p>
            <p className="mt-0.5 text-sm text-blue-100">
              Based on residency, sharing &amp; burst profile
            </p>
          </div>
          <div className="p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Why we chose {rec.deploymentModel}
            </p>
            <ul className="mt-3 space-y-2.5">
              {rec.deploymentReasoning.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Evaluated Input Snapshot */}
      <div className="cw-card mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Evaluated Workload Snapshot
          </h2>
          <div className="flex flex-wrap gap-2">
            <Badge variant={getServiceModelVariant(rec.serviceModel)}>
              {rec.serviceModel}
            </Badge>
            <Badge variant={getDeploymentVariant(rec.deploymentModel)}>
              {rec.deploymentModel}
            </Badge>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Users', value: formatNumber(inputs?.users) },
            { label: 'Peak Traffic', value: `${rec.trafficProfile.peakRps} req/s` },
            { label: 'Average Traffic', value: `${rec.trafficProfile.averageRps} req/s` },
            { label: 'Peak/Avg Ratio', value: `${rec.trafficProfile.peakToAverageRatio}x` },
            { label: 'Storage', value: `${inputs?.storageGB} GB` },
            {
              label: 'Lowest Monthly Cost',
              value: cheapest ? formatINR(cheapest.totalMonthlyCost) : '—',
            },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                {item.label}
              </p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Alternative Options Trade-offs */}
      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Alternative Service Models
          </h2>
          <Link
            to="/how-we-decide"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
          >
            View all decision rules
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rec.alternativeOptions.map((alt) => (
            <div key={alt.model} className="cw-card p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  {alt.model} — {alt.label}
                </h3>
                <Badge variant={getServiceModelVariant(alt.model)}>
                  Alternative
                </Badge>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                <strong className="text-slate-800">Management:</strong>{' '}
                {alt.managementLevel}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                <strong className="text-slate-800">Benefit:</strong>{' '}
                {alt.keyBenefit}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
