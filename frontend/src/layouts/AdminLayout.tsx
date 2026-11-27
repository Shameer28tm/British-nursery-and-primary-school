import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpenCheck,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Plug,
  School,
  Search,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';
import { apiRequest } from '../lib/api';
import { DashboardAnalytics } from '../types/api';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/leads', label: 'Leads CRM', icon: Users },
  { to: '/admin/pipeline', label: 'Pipeline', icon: Kanban },
  { to: '/admin/conversations', label: 'Conversations', icon: MessageSquareText },
  { to: '/admin/follow-ups', label: 'Follow-ups', icon: CalendarClock },
  { to: '/admin/campus-visits', label: 'Campus Visits', icon: CalendarDays },
  { to: '/admin/knowledge-base', label: 'Knowledge Base', icon: BookOpenCheck },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/school-profile', label: 'School Profile', icon: School },
  { to: '/admin/integrations', label: 'Integrations', icon: Plug },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const { user, demoMode, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const { data: dashData } = useQuery({
    queryKey: ['admin-dashboard-header'],
    queryFn: () => apiRequest<{ analytics: DashboardAnalytics }>('/admin/dashboard', { auth: true }),
    enabled: Boolean(user),
  });

  const currentNav = ADMIN_NAV.find((n) => location.pathname.startsWith(n.to));
  const dueCount = dashData?.analytics.summary.followups_due ?? 0;

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigate(`/admin/leads?search=${encodeURIComponent(globalSearch.trim())}`);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-navy-900 text-slate-200 border-r border-navy-800">
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-navy-800">
          <div className="h-8 w-8 rounded-lg bg-brand-600 flex items-center justify-center font-bold text-white text-sm">
            BS
          </div>
          <div>
            <p className="text-sm font-bold text-white leading-tight">British School AI</p>
            <p className="text-[11px] text-slate-400">Admissions Admin CRM</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Admin Navigation">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-navy-800 p-4 text-xs text-slate-400 space-y-2">
          <Link to="/" className="block text-brand-200 hover:text-white underline">
            ← View Public Website
          </Link>
          {demoMode && (
            <span className="inline-block rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
              DEMO MODE ISOLATED
            </span>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 bg-navy-900 text-slate-200 flex flex-col z-10">
            <div className="flex h-16 items-center justify-between px-4 border-b border-navy-800">
              <span className="font-bold text-white text-sm">British School AI</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="p-1 text-slate-300"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                        isActive ? 'bg-brand-600 text-white' : 'text-slate-300 hover:bg-navy-800'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500">
              <span>Admin</span>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-slate-900">
                {currentNav?.label ?? 'Workspace'}
              </span>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search leads by parent name or phone..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 py-1.5 text-sm focus:bg-white focus:border-brand-500 focus:outline-none"
              />
            </div>
          </form>

          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <Bell className="h-5 w-5" />
              {dueCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white flex items-center justify-center">
                  {dueCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-12 top-12 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-30">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-slate-900">Follow-up Reminders</p>
                  <Link
                    to="/admin/follow-ups"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-brand-700 hover:underline"
                  >
                    View all
                  </Link>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {(dashData?.analytics.due_followups ?? []).length === 0 ? (
                    <p className="text-xs text-slate-500">No scheduled follow-ups due.</p>
                  ) : (
                    dashData?.analytics.due_followups.map((f) => (
                      <div key={f.id} className="rounded-lg bg-slate-50 p-2 text-xs">
                        <p className="font-medium text-slate-800">{f.title}</p>
                        <p className="text-slate-500">{new Date(f.due_at).toLocaleString('en-IN')}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span className="h-6 w-6 rounded-full bg-navy-900 text-white flex items-center justify-center text-[11px] font-bold">
                {user?.full_name.slice(0, 1) ?? 'A'}
              </span>
              <span className="hidden sm:inline max-w-[130px] truncate">{user?.full_name}</span>
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-12 w-60 rounded-xl border border-slate-200 bg-white p-3 shadow-xl z-30 text-xs">
                <p className="font-semibold text-slate-900">{user?.full_name}</p>
                <p className="text-slate-500 truncate">{user?.email}</p>
                <p className="mt-1 inline-block rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                  Role: {user?.role}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/admin/login');
                  }}
                  className="mt-3 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-rose-700 hover:bg-rose-50 font-medium"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
