import { useState } from 'react';
import { NavLink, Link, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Sparkles,
  IndianRupee,
  Activity,
  FolderKanban,
  GitCompareArrows,
  BookOpen,
  Settings,
  Cloud,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from 'lucide-react';
import { useCloudWise } from '../hooks/useCloudWise';
import Toast from '../components/Toast';

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
  { label: 'New Workload', to: '/workload', icon: PlusCircle },
  { label: 'Recommendations', to: '/recommendations', icon: Sparkles },
  { label: 'Cost Comparison', to: '/costs', icon: IndianRupee },
  { label: 'Auto Scaling Simulator', to: '/simulator', icon: Activity },
  { label: 'Saved Scenarios', to: '/scenarios', icon: FolderKanban },
  { label: 'Compare Scenarios', to: '/compare', icon: GitCompareArrows },
  { label: 'How We Decide', to: '/how-we-decide', icon: BookOpen },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export default function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { activeEvaluation, apiConnected } = useCloudWise();

  const activeName =
    activeEvaluation?.name || activeEvaluation?.workloadInputs?.name || null;

  const renderNavLinks = (isCollapsed = false, onNavigate) => (
    <nav className="flex-1 space-y-1 px-3 py-4">
      {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={isCollapsed ? label : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            } ${isCollapsed ? 'justify-center px-2' : ''}`
          }
        >
          <Icon className="h-[18px] w-[18px] shrink-0" />
          {!isCollapsed && <span className="truncate">{label}</span>}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden border-r border-slate-200/80 bg-white lg:flex lg:flex-col lg:transition-all lg:duration-200 ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
          <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-blue-700 text-white shadow-sm">
              <Cloud className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
                  CloudWise
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  ABES Cloud Advisor
                </p>
              </div>
            )}
          </Link>
        </div>

        {renderNavLinks(collapsed)}

        <div className="border-t border-slate-100 p-3">
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 to-blue-700 text-white">
                  <Cloud className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">CloudWise</p>
                  <p className="text-[11px] text-slate-400">ABES Cloud Advisor</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(false, () => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {activeName ? (
              <div className="flex items-center gap-2 truncate rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                <span className="truncate">Active: {activeName}</span>
              </div>
            ) : (
              <span className="text-xs font-medium text-slate-400">
                Fictional ABES Cloud rates · Simulation only
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:flex ${
                apiConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-700'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {apiConnected ? 'API Connected' : 'API Offline'}
            </div>
            <Link
              to="/workload"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-slate-900 to-blue-700 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:opacity-95"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Workload</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <Toast />
    </div>
  );
}
