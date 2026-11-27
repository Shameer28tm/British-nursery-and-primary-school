import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Plus, XCircle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatIST } from '../../lib/utils';
import { useToast } from '../../hooks/useToast';
import { Button, Card, EmptyState, LoadingState } from '../../components/ui/primitives';
import { FollowupTask, Lead } from '../../types/api';

export function FollowupsPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [leadId, setLeadId] = useState('');
  const [title, setTitle] = useState('');
  const [dueAt, setDueAt] = useState(() => new Date(Date.now() + 3600_000).toISOString().slice(0, 16));
  const [channel, setChannel] = useState<'phone' | 'whatsapp' | 'email' | 'in_person'>('phone');

  const followupsQuery = useQuery({
    queryKey: ['admin-followups', statusFilter],
    queryFn: () =>
      apiRequest<{ followups: FollowupTask[] }>(
        `/admin/followups${statusFilter ? `?status=${statusFilter}` : ''}`,
        { auth: true },
      ),
  });

  const leadsQuery = useQuery({
    queryKey: ['admin-leads-for-followup'],
    queryFn: () => apiRequest<{ leads: Lead[] }>('/admin/leads', { auth: true }),
  });

  const leadMap = new Map((leadsQuery.data?.leads ?? []).map((l) => [l.id, l.parent_name]));

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!leadId || !title.trim()) return;
    try {
      await apiRequest('/admin/followups', {
        method: 'POST',
        body: {
          lead_id: leadId,
          channel,
          title,
          due_at: new Date(dueAt).toISOString(),
        },
        auth: true,
      });
      setTitle('');
      await queryClient.invalidateQueries({ queryKey: ['admin-followups'] });
      notify({ title: 'Follow-up task scheduled', variant: 'success' });
    } catch (err) {
      notify({
        title: 'Unable to schedule follow-up',
        description: err instanceof Error ? err.message : 'Check lead opt-out status.',
        variant: 'error',
      });
    }
  }

  async function updateTask(id: string, status: 'completed' | 'cancelled' | 'scheduled') {
    await apiRequest(`/admin/followups/${id}`, {
      method: 'PATCH',
      body: {
        status,
        due_at:
          status === 'scheduled' ? new Date(Date.now() + 24 * 3600_000).toISOString() : undefined,
      },
      auth: true,
    });
    await queryClient.invalidateQueries({ queryKey: ['admin-followups'] });
    notify({ title: `Task marked ${status}`, variant: 'success' });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Follow-up Automation &amp; Tasks</h1>
        <p className="text-sm text-slate-600">
          Suggested sequence: Immediate acknowledgement → Next-day → Third-day (auto-pauses on
          opt-out, visit booking, or staff handover).
        </p>
      </div>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Schedule Follow-up Task</h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <select
            required
            value={leadId}
            onChange={(e) => setLeadId(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Select Parent Lead *</option>
            {(leadsQuery.data?.leads ?? []).map((l) => (
              <option key={l.id} value={l.id}>
                {l.parent_name} ({l.interested_grade})
              </option>
            ))}
          </select>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Follow-up action title *"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={channel}
            onChange={(e) =>
              setChannel(e.target.value as 'phone' | 'whatsapp' | 'email' | 'in_person')
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="phone">Phone Call</option>
            <option value="whatsapp">WhatsApp (Opt-in only)</option>
            <option value="email">Email</option>
            <option value="in_person">In Person</option>
          </select>
          <input
            type="datetime-local"
            required
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <Button type="submit">
            <Plus className="h-4 w-4" />
            Schedule
          </Button>
        </form>
      </Card>

      <div className="flex gap-2">
        {['', 'scheduled', 'completed', 'paused', 'cancelled'].map((s) => (
          <Button
            key={s || 'all'}
            size="sm"
            variant={statusFilter === s ? 'primary' : 'outline'}
            onClick={() => setStatusFilter(s)}
          >
            {s ? s.toUpperCase() : 'ALL'}
          </Button>
        ))}
      </div>

      {followupsQuery.isLoading ? (
        <LoadingState label="Loading follow-up tasks..." />
      ) : (followupsQuery.data?.followups ?? []).length === 0 ? (
        <EmptyState title="No follow-up tasks" description="Create a scheduled follow-up above." />
      ) : (
        <div className="space-y-3">
          {followupsQuery.data?.followups.map((t) => (
            <Card key={t.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-slate-900">{t.title}</p>
                <p className="text-xs text-slate-600">
                  Parent: {leadMap.get(t.lead_id) ?? t.lead_id} · Channel: {t.channel} · Due:{' '}
                  {formatIST(t.due_at)} · Status:{' '}
                  <strong className="uppercase">{t.status}</strong>
                </p>
                {t.cancelled_reason && (
                  <p className="text-xs text-amber-700 mt-1">Note: {t.cancelled_reason}</p>
                )}
              </div>
              <div className="flex gap-2">
                {t.status === 'scheduled' && (
                  <>
                    <Button size="sm" onClick={() => updateTask(t.id, 'completed')}>
                      <Check className="h-3.5 w-3.5" />
                      Complete
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateTask(t.id, 'scheduled')}
                    >
                      Reschedule +24h
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateTask(t.id, 'cancelled')}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
