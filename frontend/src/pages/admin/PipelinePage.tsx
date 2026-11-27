import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../lib/api';
import { LEAD_STATUS_LABELS } from '../../lib/utils';
import { useToast } from '../../hooks/useToast';
import { Card, LoadingState } from '../../components/ui/primitives';
import { Lead, LeadStatus } from '../../types/api';

const STAGES: LeadStatus[] = [
  'new_lead',
  'contacted',
  'interested',
  'visit_scheduled',
  'application_started',
  'admitted',
  'not_interested',
];

export function PipelinePage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-leads'],
    queryFn: () => apiRequest<{ leads: Lead[] }>('/admin/leads', { auth: true }),
  });

  if (isLoading) return <LoadingState label="Loading admission pipeline..." />;
  const leads = data?.leads ?? [];

  async function moveLead(id: string, nextStatus: LeadStatus) {
    await apiRequest(`/admin/leads/${id}`, {
      method: 'PATCH',
      body: { status: nextStatus },
      auth: true,
    });
    await queryClient.invalidateQueries({ queryKey: ['admin-leads'] });
    notify({ title: `Moved to ${LEAD_STATUS_LABELS[nextStatus]}`, variant: 'success' });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admissions Pipeline</h1>
        <p className="text-sm text-slate-600">
          Track enquiries across every admissions stage from New Lead to Admitted.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {STAGES.map((stage) => {
          const items = leads.filter((l) => l.status === stage);
          return (
            <Card key={stage} className="p-4 bg-slate-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-navy-900">
                  {LEAD_STATUS_LABELS[stage]}
                </h2>
                <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-xs font-semibold">
                  {items.length}
                </span>
              </div>
              <div className="space-y-2.5">
                {items.map((l) => (
                  <div key={l.id} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <Link
                      to={`/admin/leads/${l.id}`}
                      className="block text-sm font-semibold text-brand-700 hover:underline"
                    >
                      {l.parent_name}
                    </Link>
                    <p className="text-xs text-slate-600">
                      {l.interested_grade} · {l.normalized_phone}
                    </p>
                    <select
                      aria-label={`Change stage for ${l.parent_name}`}
                      value={l.status}
                      onChange={(e) => moveLead(l.id, e.target.value as LeadStatus)}
                      className="w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs"
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>
                          {LEAD_STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
