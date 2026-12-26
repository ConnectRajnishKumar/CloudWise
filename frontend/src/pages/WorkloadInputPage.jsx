import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Save,
  RotateCcw,
  AlertCircle,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import {
  estimateWorkload,
  createScenario,
  updateScenario,
  getScenarioById,
} from '../services/api';
import PageHeader from '../components/PageHeader';
import TrafficCurvePreview from '../components/charts/TrafficCurvePreview';
import { getApiErrorMessage } from '../utils/formatters';

const DEFAULT_CURVE = Array(24).fill(50);

const INITIAL_FORM = {
  name: '',
  templateId: 'custom',
  users: 250,
  storageGB: 100,
  dataTransferGB: 50,
  requiresOsControl: false,
  mustRemainOnCampus: false,
  prefersReadyMadeSoftware: false,
  hybridWorkloadSplit: false,
  sharesWithInstitutions: false,
  preferredVmSize: '',
  simulationModel: '',
  hourlyRps: DEFAULT_CURVE,
};

export default function WorkloadInputPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');

  const {
    config,
    setActiveEvaluation,
    refreshScenarios,
    showToast,
  } = useCloudWise();

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [busyAction, setBusyAction] = useState(null); // 'estimate' | 'save' | null
  const [loadingEdit, setLoadingEdit] = useState(false);

  const templates = config?.trafficTemplates || [];

  // Populate form when editing an existing scenario via /workload?edit=:id
  useEffect(() => {
    if (!editId) return;
    let cancelled = false;
    setLoadingEdit(true);
    getScenarioById(editId)
      .then((scenario) => {
        if (cancelled) return;
        const w = scenario.workloadInputs;
        setForm({
          name: scenario.name || w.name || '',
          templateId: w.templateId || 'custom',
          users: w.users ?? 250,
          storageGB: w.storageGB ?? 100,
          dataTransferGB: w.dataTransferGB ?? 50,
          requiresOsControl: Boolean(w.requiresOsControl),
          mustRemainOnCampus: Boolean(w.mustRemainOnCampus),
          prefersReadyMadeSoftware: Boolean(w.prefersReadyMadeSoftware),
          hybridWorkloadSplit: Boolean(w.hybridWorkloadSplit),
          sharesWithInstitutions: Boolean(w.sharesWithInstitutions),
          preferredVmSize: w.preferredVmSize || '',
          simulationModel: w.simulationModel || '',
          hourlyRps: Array.isArray(w.hourlyRps) && w.hourlyRps.length === 24 ? w.hourlyRps : DEFAULT_CURVE,
        });
      })
      .catch((err) => {
        if (!cancelled) setSubmitError(getApiErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingEdit(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editId]);

  const applyTemplate = (template) => {
    setForm((prev) => ({
      ...prev,
      templateId: template.id,
      hourlyRps: [...template.hourlyRps],
    }));
    setErrors((prev) => ({ ...prev, hourlyRps: undefined }));
  };

  const handleHourChange = (index, rawValue) => {
    const updated = [...form.hourlyRps];
    updated[index] = rawValue === '' ? '' : Number(rawValue);
    setForm((prev) => ({
      ...prev,
      templateId: 'custom',
      hourlyRps: updated,
    }));
  };

  const validateClient = () => {
    const next = {};
    if (!form.name.trim()) {
      next.name = 'Please enter an application or workload name.';
    }
    const usersNum = Number(form.users);
    if (!Number.isInteger(usersNum) || usersNum < 1) {
      next.users = 'Users must be a whole number of at least 1.';
    }
    const storageNum = Number(form.storageGB);
    if (!Number.isFinite(storageNum) || storageNum < 0) {
      next.storageGB = 'Storage must be 0 GB or greater.';
    }
    const transferNum = Number(form.dataTransferGB);
    if (!Number.isFinite(transferNum) || transferNum < 0) {
      next.dataTransferGB = 'Outgoing data transfer must be 0 GB or greater.';
    }
    const badRps = form.hourlyRps.some(
      (v) => v === '' || !Number.isFinite(Number(v)) || Number(v) < 0
    );
    if (form.hourlyRps.length !== 24 || badRps) {
      next.hourlyRps = 'All 24 hourly RPS values must be valid numbers >= 0.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const buildPayload = () => ({
    name: form.name.trim(),
    templateId: form.templateId,
    users: Number(form.users),
    storageGB: Number(form.storageGB),
    dataTransferGB: Number(form.dataTransferGB),
    requiresOsControl: Boolean(form.requiresOsControl),
    mustRemainOnCampus: Boolean(form.mustRemainOnCampus),
    prefersReadyMadeSoftware: Boolean(form.prefersReadyMadeSoftware),
    hybridWorkloadSplit: Boolean(form.hybridWorkloadSplit),
    sharesWithInstitutions: Boolean(form.sharesWithInstitutions),
    preferredVmSize: form.preferredVmSize || null,
    simulationModel: form.simulationModel || null,
    hourlyRps: form.hourlyRps.map((v) => Number(v)),
  });

  const handleEstimate = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validateClient()) return;

    setBusyAction('estimate');
    try {
      const result = await estimateWorkload(buildPayload());
      setActiveEvaluation({
        name: result.workloadInputs.name,
        ...result,
      });
      showToast('Analysis complete — viewing recommendation.');
      navigate('/recommendations');
    } catch (err) {
      setSubmitError(getApiErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSave = async () => {
    setSubmitError(null);
    if (!validateClient()) return;

    setBusyAction('save');
    try {
      const payload = buildPayload();
      const saved = editId
        ? await updateScenario(editId, payload)
        : await createScenario(payload);
      setActiveEvaluation(saved);
      await refreshScenarios();
      showToast(editId ? 'Scenario updated in MongoDB.' : 'Scenario saved to MongoDB.');
      navigate(`/scenario/${saved._id}`);
    } catch (err) {
      setSubmitError(getApiErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  };

  const peakRps = Math.max(
    0,
    ...form.hourlyRps.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
  );
  const avgRps = Math.round(
    form.hourlyRps.reduce(
      (sum, v) => sum + (Number.isFinite(Number(v)) ? Number(v) : 0),
      0
    ) / 24
  );

  if (loadingEdit) {
    return (
      <div className="cw-card flex items-center justify-center gap-2 p-16 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading scenario for editing…
      </div>
    );
  }

  return (
    <div className="cw-animate-in">
      <PageHeader
        title={editId ? 'Edit Workload Scenario' : 'New Workload Analysis'}
        description="Enter your application requirements and 24-hour traffic curve. All calculations run on the CloudWise backend."
        actions={
          <button
            type="button"
            onClick={() => {
              setForm(INITIAL_FORM);
              setErrors({});
              setSubmitError(null);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Form
          </button>
        }
      />

      {submitError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleEstimate} className="space-y-6">
        {/* Core workload details */}
        <section className="cw-card p-6">
          <h2 className="text-base font-semibold text-slate-900">
            1. Workload Profile
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Core capacity, storage, and transfer metrics
          </p>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Application / Workload Name *
              </label>
              <input
                type="text"
                placeholder="e.g. ABES Student Portal"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-rose-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Number of Users *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.users}
                onChange={(e) => setForm({ ...form, users: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500"
              />
              {errors.users && (
                <p className="mt-1 text-xs text-rose-600">{errors.users}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Storage Requirement (GB) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.storageGB}
                onChange={(e) => setForm({ ...form, storageGB: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500"
              />
              {errors.storageGB && (
                <p className="mt-1 text-xs text-rose-600">{errors.storageGB}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Monthly Outgoing Data Transfer (GB) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.dataTransferGB}
                onChange={(e) =>
                  setForm({ ...form, dataTransferGB: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500"
              />
              {errors.dataTransferGB && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.dataTransferGB}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Preferred IaaS VM Size (Optional)
              </label>
              <select
                value={form.preferredVmSize}
                onChange={(e) =>
                  setForm({ ...form, preferredVmSize: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500"
              >
                <option value="">Auto-select based on peak RPS</option>
                <option value="small">Small (2 vCPU, 4 GB, ₹4/hr, 100 RPS)</option>
                <option value="medium">Medium (4 vCPU, 8 GB, ₹8/hr, 200 RPS)</option>
                <option value="large">Large (8 vCPU, 16 GB, ₹16/hr, 400 RPS)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Control & Compliance */}
        <section className="cw-card p-6">
          <h2 className="text-base font-semibold text-slate-900">
            2. Control &amp; Compliance Requirements
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Drives service model (IaaS / PaaS / SaaS) and deployment model rules
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-medium text-slate-900">
                Is OS-level control required? *
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Custom kernel, drivers, SSH root access, or legacy server installs.
              </p>
              <div className="mt-3 flex gap-2">
                {[
                  { label: 'Yes', value: true },
                  { label: 'No', value: false },
                ].map((opt) => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() =>
                      setForm({ ...form, requiresOsControl: opt.value })
                    }
                    className={`rounded-lg border px-4 py-1.5 text-xs font-medium transition ${
                      form.requiresOsControl === opt.value
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-medium text-slate-900">
                Must data remain on campus? *
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Strict data residency, privacy, or institutional compliance rules.
              </p>
              <div className="mt-3 flex gap-2">
                {[
                  { label: 'Yes', value: true },
                  { label: 'No', value: false },
                ].map((opt) => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() =>
                      setForm({ ...form, mustRemainOnCampus: opt.value })
                    }
                    className={`rounded-lg border px-4 py-1.5 text-xs font-medium transition ${
                      form.mustRemainOnCampus === opt.value
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Optional advanced rule hints */}
          <div className="mt-4 rounded-xl bg-slate-50 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-700">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Optional Architecture Hints
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={form.prefersReadyMadeSoftware}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      prefersReadyMadeSoftware: e.target.checked,
                    })
                  }
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>Prefer ready-made software subscription (SaaS)</span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={form.hybridWorkloadSplit}
                  onChange={(e) =>
                    setForm({ ...form, hybridWorkloadSplit: e.target.checked })
                  }
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>Split sensitive data on campus + public web layer (Hybrid)</span>
              </label>
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={form.sharesWithInstitutions}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      sharesWithInstitutions: e.target.checked,
                    })
                  }
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>Shared across multiple institutions (Community Cloud)</span>
              </label>
            </div>
          </div>
        </section>

        {/* 24-hour Traffic Curve */}
        <section className="cw-card p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                3. 24-Hour Traffic Curve (Requests / Second)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Select a predefined template or edit individual hourly values directly.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                Avg: {avgRps} req/s
              </span>
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-medium text-blue-700">
                Peak: {peakRps} req/s
              </span>
            </div>
          </div>

          {/* Template selector pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                title={tpl.description}
                className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                  form.templateId === tpl.id
                    ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/40'
                }`}
              >
                {tpl.name}
              </button>
            ))}
          </div>

          {/* Live interactive preview */}
          <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
            <TrafficCurvePreview hourlyRps={form.hourlyRps} />
          </div>

          {/* Editable 24-value grid */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {form.hourlyRps.map((val, hour) => (
              <label
                key={hour}
                className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 px-2.5 py-2"
              >
                <span className="text-[11px] font-medium text-slate-500">
                  {String(hour).padStart(2, '0')}:00
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={val}
                  onChange={(e) => handleHourChange(hour, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-blue-500"
                />
              </label>
            ))}
          </div>
          {errors.hourlyRps && (
            <p className="mt-2 text-xs text-rose-600">{errors.hourlyRps}</p>
          )}
        </section>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
          >
            {busyAction === 'save' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {editId ? 'Update Saved Scenario' : 'Save Scenario to Database'}
          </button>

          <button
            type="submit"
            disabled={busyAction !== null}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-slate-900 to-blue-700 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
          >
            {busyAction === 'estimate' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Analyze &amp; Recommend
          </button>
        </div>
      </form>
    </div>
  );
}
