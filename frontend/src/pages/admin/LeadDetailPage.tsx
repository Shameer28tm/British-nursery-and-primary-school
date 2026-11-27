import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatIST, LEAD_STATUS_LABELS } from '../../lib/utils';
import { useToast } from '../../hooks/useToast';
import { Button, Card, ErrorBanner, LoadingState } from '../../components/ui/primitives';
import {
  CampusVisit,
  FollowupTask,
  Lead,
  LeadActivity,
  LeadPriority,
  LeadStatus,
  Message,
  StaffProfile,
} from '../../types/api';

interface LeadDetailResponse {
  lead: Lead;
  activities: LeadActivity[];
  followups: FollowupTask[];
  visits: CampusVisit[];
  messages: Message[];
}

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const detailQuery = useQuery({
    queryKey: ['admin-lead-detail', id],
    queryFn: () => apiRequest<LeadDetailResponse>(`/admin/leads/${id}`, { auth: true }),
    enabled: Boolean(id),
  });

  const staffQuery = useQuery({
    queryKey: ['admin-staff'],
    queryFn: () => apiRequest<{ staff: StaffProfile[] }>('/admin/staff', { auth: true }),
  });

  const [parentName, setParentName] = useState('');
  const [status, setStatus] = useState<LeadStatus>('new_lead');
  const [priority, setPriority] = useState<LeadPriority>('normal');
  const [grade, setGrade] = useState('LKG');
  const [assignedId, setAssignedId] = useState('');
  const [optedOut, setOptedOut] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const l = detailQuery.data?.lead;
    if (l) {
      setParentName(l.parent_name);
      setStatus(l.status);
      setPriority(l.priority);
      setGrade(l.interested_grade);
      setAssignedId(l.assigned_counsellor_id ?? '');
      setOptedOut(l.opted_out);
    }
  }, [detailQuery.data?.lead]);

  if (detailQuery.isLoading) return <LoadingState label="Loading lead details..." />;
  if (detailQuery.error || !detailQuery.data) {
    return <ErrorBanner message="Unable to load lead details." />;
  }

  const { lead, activities, followups, visits, messages } = detailQuery.data;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/admin/leads/${lead.id}`, {
        method: 'PATCH',
        body: {
          parent_name: parentName,
          status,
          priority,
          interested_grade: grade,
          assigned_counsellor_id: assignedId || null,
          opted_out: optedOut,
          note: noteText.trim() || undefined,
        },
        auth: true,
      });
      setNoteText('');
      await queryClient.invalidateQueries({ queryKey: ['admin-lead-detail', id] });
      notify({ title: 'Lead saved', variant: 'success' });
    } catch (err) {
      notify({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to save changes.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/leads"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Leads CRM
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{lead.parent_name}</h1>
          <p className="text-xs text-slate-500">
            Normalized Phone: <span className="font-mono">{lead.normalized_phone}</span> · AI Score
            Signal (internal only): {lead.ai_lead_score ?? '—'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-6">
          <Card className="p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Edit Enquiry &amp; Assignment
            </h2>
            <form onSubmit={handleSave} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Parent Name</label>
                <input
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as LeadStatus)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    {Object.entries(LEAD_STATUS_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as LeadPriority)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Grade</label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    <option value="LKG">LKG</option>
                    <option value="UKG">UKG</option>
                    <option value="Class 1">Class 1</option>
                    <option value="Class 2">Class 2</option>
                    <option value="Class 3">Class 3</option>
                    <option value="Class 4">Class 4</option>
                    <option value="Class 5">Class 5</option>
                    <option value="Undecided">Undecided</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Assigned Staff
                  </label>
                  <select
                    value={assignedId}
                    onChange={(e) => setAssignedId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    <option value="">Unassigned</option>
                    {(staffQuery.data?.staff ?? []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={optedOut}
                  onChange={(e) => setOptedOut(e.target.checked)}
                />
                Parent opted out / withdraw communication permission (auto-pauses follow-ups)
              </label>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Add Internal Note
                </label>
                <textarea
                  rows={2}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Log call summary or counsellor note..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          </Card>

          <Card className="p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">AI Conversation History</h2>
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500">No linked chat messages yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {messages.map((m) => (
                  <div key={m.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                    <div className="flex justify-between text-slate-500 mb-1">
                      <span className="font-semibold uppercase">{m.sender_type}</span>
                      <span>{formatIST(m.created_at)}</span>
                    </div>
                    <p className="text-slate-800">{m.content}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <Card className="p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Follow-ups ({followups.length}) &amp; Visits ({visits.length})
            </h2>
            <div className="space-y-2 text-xs">
              {followups.map((f) => (
                <div key={f.id} className="rounded-lg border border-slate-200 p-2.5 flex justify-between">
                  <div>
                    <p className="font-medium text-slate-900">{f.title}</p>
                    <p className="text-slate-500">Due: {formatIST(f.due_at)}</p>
                  </div>
                  <span className="font-semibold uppercase text-navy-900">{f.status}</span>
                </div>
              ))}
              {visits.map((v) => (
                <div key={v.id} className="rounded-lg border border-amber-200 bg-amber-50 p-2.5">
                  <p className="font-medium text-amber-950">
                    Campus Visit: {v.visit_date} · {v.time_slot} ({v.timezone})
                  </p>
                  <p className="text-amber-800">Status: {v.status}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Status &amp; Activity Timeline</h2>
            <div className="space-y-3 text-xs">
              {activities.map((a) => (
                <div key={a.id} className="border-l-2 border-navy-900 pl-3">
                  <p className="font-medium text-slate-900">{a.summary}</p>
                  <p className="text-slate-500">
                    {a.actor_type} · {formatIST(a.created_at)}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
