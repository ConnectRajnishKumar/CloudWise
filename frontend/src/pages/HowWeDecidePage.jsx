import { BookOpen, Server, Globe, Calculator } from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import PageHeader from '../components/PageHeader';
import Badge, {
  getServiceModelVariant,
  getDeploymentVariant,
} from '../components/Badge';
import EmptyState from '../components/EmptyState';
import { formatINR } from '../utils/formatters';

export default function HowWeDecidePage() {
  const { config, configLoading } = useCloudWise();

  if (configLoading) {
    return (
      <div className="cw-card p-10 text-center text-sm text-slate-500">
        Loading decision rules and rate card from backend…
      </div>
    );
  }

  if (!config) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Backend configuration unavailable"
        description="Start the CloudWise backend API so this page can display the exact live decision rules, system parameters, and ABES Cloud rate card."
      />
    );
  }

  const { systemParameters: sp, rateCard: rc, decisionRules: rules } = config;

  return (
    <div className="cw-animate-in space-y-6">
      <PageHeader
        title="How We Decide"
        description="Transparent rule-based logic, central system parameters, and fictional ABES Cloud rate card loaded live from GET /api/config."
      />

      {/* System Parameters */}
      <section className="cw-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Calculator className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Central System Parameters &amp; Scaling Formula
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Target Utilisation', value: `${Math.round(sp.targetUtilisation * 100)}%` },
            { label: 'Minimum Instances', value: sp.minInstances },
            { label: 'Scale-Up Delay', value: `${sp.scaleUpDelayHours} hour` },
            { label: 'Billing Period', value: `${sp.billingPeriodDays} days` },
            { label: 'Total Billing Hours', value: `${sp.totalBillingHours} hrs` },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                {item.label}
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-xl bg-slate-900 px-4 py-3 font-mono text-xs text-blue-100">
          instances = max(minInstances, ceil(requestsPerSecond / (instanceCapacity × targetUtilisation)))
        </div>
      </section>

      {/* Service Model Decision Rules */}
      <section className="cw-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Server className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Service Model Rules (Evaluated in Priority Order)
          </h2>
        </div>
        <div className="space-y-3">
          {rules?.serviceModels?.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="slate">Rule {rule.id}</Badge>
                <Badge variant={getServiceModelVariant(rule.model)}>
                  {rule.model}
                </Badge>
                <span className="text-xs font-medium text-slate-500">
                  Priority {rule.priority}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-slate-900">
                Condition: {rule.condition}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {rule.explanation}
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                <strong>Best for:</strong> {rule.bestFor}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Deployment Model Decision Rules */}
      <section className="cw-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Globe className="h-5 w-5 text-blue-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Deployment Model Rules (Evaluated in Priority Order)
          </h2>
        </div>
        <div className="space-y-3">
          {rules?.deploymentModels?.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="slate">Rule {rule.id}</Badge>
                <Badge variant={getDeploymentVariant(rule.model)}>
                  {rule.model}
                </Badge>
                <span className="text-xs font-medium text-slate-500">
                  Priority {rule.priority}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-slate-900">
                Condition: {rule.condition}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {rule.explanation}
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                <strong>Best for:</strong> {rule.bestFor}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Fictional ABES Cloud Rate Card */}
      <section className="cw-card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            ABES Cloud Rate Card (Fictional Academic Rates)
          </h2>
          <p className="text-xs text-slate-500">{config.note}</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Resource</th>
                <th className="px-5 py-3">Specification</th>
                <th className="px-5 py-3">Capacity</th>
                <th className="px-5 py-3 text-right">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {['small', 'medium', 'large'].map((tier) => {
                const vm = rc.iaas[tier];
                return (
                  <tr key={vm.id}>
                    <td className="px-5 py-3 font-medium text-slate-900">{vm.name}</td>
                    <td className="px-5 py-3 text-slate-600">
                      {vm.vcpu} vCPU, {vm.ramGB} GB RAM
                    </td>
                    <td className="px-5 py-3 text-slate-600">{vm.capacityRps} req/s</td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-900">
                      {formatINR(vm.hourlyRate)}/hour
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">Reserved IaaS</td>
                <td className="px-5 py-3 text-slate-600">
                  All {sp.totalBillingHours} hours billed
                </td>
                <td className="px-5 py-3 text-slate-600">Matches selected VM</td>
                <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                  {Math.round(rc.iaas.reservedDiscount * 100)}% discount
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">{rc.paas.name}</td>
                <td className="px-5 py-3 text-slate-600">Scales 1 instance at a time</td>
                <td className="px-5 py-3 text-slate-600">{rc.paas.capacityRps} req/s</td>
                <td className="px-5 py-3 text-right font-semibold text-slate-900">
                  {formatINR(rc.paas.hourlyRate)}/hour
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">{rc.saas.name}</td>
                <td className="px-5 py-3 text-slate-600">Managed subscription</td>
                <td className="px-5 py-3 text-slate-600">Unlimited</td>
                <td className="px-5 py-3 text-right font-semibold text-slate-900">
                  {formatINR(rc.saas.monthlyRatePerUser)}/user/mo
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">{rc.onPremise.name}</td>
                <td className="px-5 py-3 text-slate-600">
                  {formatINR(rc.onPremise.oneTimeServerCost)} ÷ {rc.onPremise.amortisationMonths} mo
                </td>
                <td className="px-5 py-3 text-slate-600">Dedicated hardware</td>
                <td className="px-5 py-3 text-right font-semibold text-slate-900">
                  +{formatINR(rc.onPremise.monthlyPowerAndMaintenance)}/mo maint.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">Storage</td>
                <td className="px-5 py-3 text-slate-600">Block / object storage</td>
                <td className="px-5 py-3 text-slate-600">Per GB / month</td>
                <td className="px-5 py-3 text-right font-semibold text-slate-900">
                  {formatINR(rc.storage.monthlyRatePerGB)}/GB/mo
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-slate-900">
                  Outgoing Data Transfer
                </td>
                <td className="px-5 py-3 text-slate-600">Egress bandwidth</td>
                <td className="px-5 py-3 text-slate-600">Per GB</td>
                <td className="px-5 py-3 text-right font-semibold text-slate-900">
                  {formatINR(rc.dataTransfer.ratePerGB)}/GB
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
