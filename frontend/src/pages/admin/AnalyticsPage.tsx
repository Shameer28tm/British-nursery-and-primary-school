import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../../lib/api';
import { Card, LoadingState } from '../../components/ui/primitives';
import { DashboardAnalytics } from '../../types/api';

export function AnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () =>
      apiRequest<{
        analytics: DashboardAnalytics;
        ai_metrics: {
          total_requests: number;
          total_tokens_used: number;
          failed_requests: number;
          mode: string;
        };
      }>('/admin/dashboard', { auth: true }),
  });

  if (isLoading) return <LoadingState label="Loading analytics..." />;
  const analytics = data?.analytics;
  const ai = data?.ai_metrics;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admissions &amp; AI Analytics</h1>
        <p className="text-sm text-slate-600">{analytics?.summary.denominator_note}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-slate-500">AI Requests Handled</p>
          <p className="mt-1 text-2xl font-bold text-navy-900">{ai?.total_requests ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">OpenAI Tokens Tracked</p>
          <p className="mt-1 text-2xl font-bold text-navy-900">{ai?.total_tokens_used ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">AI Failures</p>
          <p className="mt-1 text-2xl font-bold text-navy-900">{ai?.failed_requests ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Active AI Mode</p>
          <p className="mt-1 text-base font-bold text-navy-900">{ai?.mode ?? 'demo_simulation'}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Pipeline Funnel Counts</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.pipeline_stages ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F2440" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Parent Language Breakdown</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.language_breakdown ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="language" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
