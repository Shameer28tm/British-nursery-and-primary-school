import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../../lib/api';
import { formatIST } from '../../lib/utils';
import { DashboardAnalytics } from '../../types/api';
import { Card, ErrorBanner, LoadingState, VerificationBadge } from '../../components/ui/primitives';

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () =>
      apiRequest<{ demo_mode: boolean; analytics: DashboardAnalytics }>('/admin/dashboard', {
        auth: true,
      }),
  });

  if (isLoading) return <LoadingState label="Loading admissions dashboard..." />;
  if (error || !data) {
    return <ErrorBanner message={error instanceof Error ? error.message : 'Failed to load dashboard.'} />;
  }

  const { analytics, demo_mode } = data;
  const s = analytics.summary;

  const kpis = [
    { label: 'Total Enquiries', value: s.total_enquiries },
    { label: "Today's Enquiries", value: s.todays_enquiries },
    { label: 'New Leads', value: s.new_leads },
    { label: 'Interested Parents', value: s.interested_parents },
    { label: 'High-Priority Leads', value: s.high_priority_leads },
    { label: 'Follow-ups Due', value: s.followups_due },
    { label: 'Campus Visits', value: s.campus_visits },
    { label: 'Applications Started', value: s.applications_started },
    { label: 'Confirmed Admissions', value: s.confirmed_admissions },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admissions Overview</h1>
          <p className="text-sm text-slate-600">
            Admission conversion rate: <strong>{s.admission_rate_percent}%</strong> ({s.denominator_note})
          </p>
        </div>
        {demo_mode && <VerificationBadge kind="demo_only" />}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-4 border-slate-200/90">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {k.label}
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums text-navy-900">{k.value}</p>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">7-Day Enquiry Trend</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.enquiry_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#0F2440" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Enquiries by Source</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.lead_sources}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="source" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Grade-Interest Distribution</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.grade_distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="grade" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F2440" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Admission Pipeline Summary</h2>
          <div className="space-y-2.5">
            {analytics.pipeline_stages.map((st) => (
              <div key={st.status} className="flex items-center justify-between text-sm">
                <span className="text-slate-700">{st.label}</span>
                <span className="font-semibold text-navy-900">{st.count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Upcoming Campus Visits</h2>
            <Link to="/admin/campus-visits" className="text-xs text-brand-700 hover:underline">
              Manage
            </Link>
          </div>
          <div className="space-y-2.5 text-xs">
            {analytics.upcoming_visits.map((v) => (
              <div key={v.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                <p className="font-semibold text-slate-900">{v.parent_name}</p>
                <p className="text-slate-600">
                  {v.visit_date} · {v.time_slot} ({v.interested_grade})
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Follow-up Reminders</h2>
            <Link to="/admin/follow-ups" className="text-xs text-brand-700 hover:underline">
              Open Tasks
            </Link>
          </div>
          <div className="space-y-2.5 text-xs">
            {analytics.due_followups.map((f) => (
              <div key={f.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                <p className="font-semibold text-slate-900">{f.title}</p>
                <p className="text-slate-600">Due: {formatIST(f.due_at)}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Recent Activity</h2>
          <div className="space-y-2.5 text-xs">
            {analytics.recent_activities.map((a) => (
              <div key={a.id} className="border-l-2 border-brand-500 pl-2.5">
                <p className="text-slate-800">{a.summary}</p>
                <p className="text-slate-400">{formatIST(a.created_at)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
