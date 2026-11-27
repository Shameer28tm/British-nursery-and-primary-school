import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Plus, Trash2 } from 'lucide-react';
import { apiRequest, getStoredToken } from '../../lib/api';
import {
  formatIST,
  getPriorityBadgeTone,
  getStatusBadgeTone,
  LEAD_STATUS_LABELS,
} from '../../lib/utils';
import { useToast } from '../../hooks/useToast';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingState,
} from '../../components/ui/primitives';
import { Lead, LeadPriority, LeadStatus, StaffProfile } from '../../types/api';

const PAGE_SIZE = 10;

export function LeadsPage() {
  const [searchParams] = useSearchParams();
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [sortBy, setSortBy] = useState<'created_at' | 'parent_name'>('created_at');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);

  // Create lead form state
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newGrade, setNewGrade] = useState('LKG');
  const [newPriority, setNewPriority] = useState<LeadPriority>('normal');

  const leadsQuery = useQuery({
    queryKey: ['admin-leads', search, statusFilter, priorityFilter, gradeFilter],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (statusFilter) qs.set('status', statusFilter);
      if (priorityFilter) qs.set('priority', priorityFilter);
      if (gradeFilter) qs.set('grade', gradeFilter);
      return apiRequest<{ leads: Lead[] }>(`/admin/leads?${qs.toString()}`, { auth: true });
    },
  });

  const staffQuery = useQuery({
    queryKey: ['admin-staff'],
    queryFn: () => apiRequest<{ staff: StaffProfile[] }>('/admin/staff', { auth: true }),
  });

  const sortedLeads = useMemo(() => {
    const list = [...(leadsQuery.data?.leads ?? [])];
    if (sortBy === 'parent_name') {
      list.sort((a, b) => a.parent_name.localeCompare(b.parent_name));
    } else {
      list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return list;
  }, [leadsQuery.data?.leads, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sortedLeads.length / PAGE_SIZE));
  const pagedLeads = sortedLeads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const staffMap = new Map((staffQuery.data?.staff ?? []).map((s) => [s.id, s.full_name]));

  async function handleQuickUpdate(id: string, patch: { status?: LeadStatus; priority?: LeadPriority }) {
    try {
      await apiRequest(`/admin/leads/${id}`, { method: 'PATCH', body: patch, auth: true });
      await queryClient.invalidateQueries({ queryKey: ['admin-leads'] });
      notify({ title: 'Lead updated', variant: 'success' });
    } catch (err) {
      notify({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update lead.',
        variant: 'error',
      });
    }
  }

  async function handleCreateLead(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ lead: Lead; isDuplicate: boolean }>('/admin/leads', {
        method: 'POST',
        body: {
          parent_name: newName,
          phone: newPhone,
          interested_grade: newGrade,
          priority: newPriority,
          enquiry_source: 'manual_admin',
        },
        auth: true,
      });
      setCreateOpen(false);
      setNewName('');
      setNewPhone('');
      await queryClient.invalidateQueries({ queryKey: ['admin-leads'] });
      notify({
        title: res.isDuplicate ? 'Duplicate phone merged' : 'Lead created',
        description: res.isDuplicate
          ? 'Matched existing normalized phone number.'
          : `${res.lead.parent_name} added.`,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Create lead failed',
        description: err instanceof Error ? err.message : 'Validation failed.',
        variant: 'error',
      });
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await apiRequest(`/admin/leads/${deleteTarget.id}`, { method: 'DELETE', auth: true });
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-leads'] });
      notify({ title: 'Lead archived', variant: 'info' });
    } catch (err) {
      notify({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to archive lead.',
        variant: 'error',
      });
    }
  }

  async function handleExportCsv() {
    const token = getStoredToken();
    const apiBase = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';
    const res = await fetch(`${apiBase}/admin/leads/export/csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const text = await res.text();
    const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'british-school-leads.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lead Management CRM</h1>
          <p className="text-sm text-slate-600">
            Normalized phone deduplication, status tracking, and follow-up scheduling.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Lead
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, phone..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            {Object.entries(LEAD_STATUS_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
          </select>
          <select
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Grades</option>
            <option value="LKG">LKG</option>
            <option value="UKG">UKG</option>
            <option value="Class 1">Class 1</option>
            <option value="Class 2">Class 2</option>
            <option value="Class 3">Class 3</option>
            <option value="Class 4">Class 4</option>
            <option value="Class 5">Class 5</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'created_at' | 'parent_name')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="created_at">Sort: Newest First</option>
            <option value="parent_name">Sort: Parent Name</option>
          </select>
        </div>
      </Card>

      {leadsQuery.isLoading ? (
        <LoadingState label="Loading leads..." />
      ) : leadsQuery.error ? (
        <ErrorBanner message="Failed to load leads." />
      ) : pagedLeads.length === 0 ? (
        <EmptyState
          title="No matching leads found"
          description="Try clearing filters or create a new parent enquiry."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Parent Name</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Child Age</th>
                  <th className="px-4 py-3">Grade</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Counsellor</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Next Follow-up</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {pagedLeads.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <Link to={`/admin/leads/${l.id}`} className="text-brand-700 hover:underline">
                        {l.parent_name}
                      </Link>
                      {l.duplicate_submission_count > 0 && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          +{l.duplicate_submission_count} dup
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{l.normalized_phone}</td>
                    <td className="px-4 py-3 text-slate-600">{l.child_age ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-800">{l.interested_grade}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{l.enquiry_source}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Priority for ${l.parent_name}`}
                        value={l.priority}
                        onChange={(e) =>
                          handleQuickUpdate(l.id, { priority: e.target.value as LeadPriority })
                        }
                        className={`rounded-full border px-2 py-0.5 text-xs font-medium ${getPriorityBadgeTone(l.priority)}`}
                      >
                        <option value="normal">Normal</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Status for ${l.parent_name}`}
                        value={l.status}
                        onChange={(e) =>
                          handleQuickUpdate(l.id, { status: e.target.value as LeadStatus })
                        }
                        className={`rounded-full border px-2 py-0.5 text-xs font-medium ${getStatusBadgeTone(l.status)}`}
                      >
                        {Object.entries(LEAD_STATUS_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {l.assigned_counsellor_id
                        ? (staffMap.get(l.assigned_counsellor_id) ?? 'Staff')
                        : 'Unassigned'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatIST(l.created_at)}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatIST(l.next_followup_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(l)}
                        aria-label={`Archive ${l.parent_name}`}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Page {page} of {totalPages} ({sortedLeads.length} leads)
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Create Lead Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Create New Lead</h2>
            <form onSubmit={handleCreateLead} className="space-y-3">
              <input
                required
                placeholder="Parent Name *"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Mobile Number *"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="LKG">LKG</option>
                <option value="UKG">UKG</option>
                <option value="Class 1">Class 1</option>
                <option value="Class 2">Class 2</option>
                <option value="Class 3">Class 3</option>
                <option value="Class 4">Class 4</option>
                <option value="Class 5">Class 5</option>
              </select>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as LeadPriority)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="normal">Normal Priority</option>
                <option value="high">High Priority</option>
                <option value="urgent">Urgent Priority</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Lead</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Archive Lead Record?"
        description={`Are you sure you want to archive ${deleteTarget?.parent_name}? Active follow-ups for this lead will be paused.`}
        confirmLabel="Archive Lead"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
