import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../hooks/useToast';
import { Button, Card, EmptyState, LoadingState, VerificationBadge } from '../../components/ui/primitives';
import { CampusVisit } from '../../types/api';

export function CampusVisitsPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-visits'],
    queryFn: () => apiRequest<{ visits: CampusVisit[]; demo_mode: boolean }>('/admin/visits', { auth: true }),
  });

  async function updateStatus(id: string, status: CampusVisit['status']) {
    try {
      await apiRequest(`/admin/visits/${id}`, {
        method: 'PATCH',
        body: { status },
        auth: true,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-visits'] });
      notify({ title: `Visit marked ${status}`, variant: 'success' });
    } catch (err) {
      notify({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update visit.',
        variant: 'error',
      });
    }
  }

  if (isLoading) return <LoadingState label="Loading campus visits..." />;
  const visits = data?.visits ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Campus Visits</h1>
          <p className="text-sm text-slate-600">
            Manage parent visits scheduled in Asia/Kolkata (IST) with conflict checking.
          </p>
        </div>
        {data?.demo_mode && <VerificationBadge kind="demo_only" />}
      </div>

      {visits.length === 0 ? (
        <EmptyState title="No campus visits scheduled" description="Visits booked by parents will appear here." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visits.map((v) => (
            <Card key={v.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-slate-900">{v.parent_name}</h2>
                  <p className="text-xs text-slate-600 font-mono">{v.normalized_phone}</p>
                </div>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold uppercase">
                  {v.status}
                </span>
              </div>
              <div className="text-sm text-slate-700">
                <p>
                  Date: <strong>{v.visit_date}</strong> · Slot: <strong>{v.time_slot}</strong> (
                  {v.timezone})
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Grade: {v.interested_grade} · Calendar Ref: {v.external_calendar_event_id ?? 'None'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" variant="secondary" onClick={() => updateStatus(v.id, 'confirmed')}>
                  Confirm
                </Button>
                <Button size="sm" variant="outline" onClick={() => updateStatus(v.id, 'completed')}>
                  Complete
                </Button>
                <Button size="sm" variant="outline" onClick={() => updateStatus(v.id, 'cancelled')}>
                  Cancel
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
