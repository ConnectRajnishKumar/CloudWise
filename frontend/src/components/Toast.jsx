import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';

export default function Toast() {
  const { toast, setToast } = useCloudWise();
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div className="fixed right-5 bottom-5 z-50 cw-animate-in">
      <div
        className={`flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg ${
          isError
            ? 'border-rose-200 bg-rose-50 text-rose-800'
            : 'border-slate-800 bg-slate-900 text-white'
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        )}
        <span className="text-sm font-medium">{toast.message}</span>
        <button
          type="button"
          onClick={() => setToast(null)}
          className="ml-1 rounded-md p-0.5 opacity-70 transition hover:opacity-100"
          aria-label="Close notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
