import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, CheckCircle2, Plus } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatIST } from '../../lib/utils';
import { useToast } from '../../hooks/useToast';
import { Button, Card, LoadingState, VerificationBadge } from '../../components/ui/primitives';
import { KnowledgeRecord } from '../../types/api';

export function KnowledgeBasePage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('admissions');
  const [content, setContent] = useState('');
  const [sourceType, setSourceType] = useState<'directory_reported' | 'demo_only' | 'admin_verified'>(
    'admin_verified',
  );
  const [academicYear, setAcademicYear] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-knowledge'],
    queryFn: () => apiRequest<{ records: KnowledgeRecord[] }>('/admin/knowledge', { auth: true }),
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/admin/knowledge', {
        method: 'POST',
        body: {
          title,
          category,
          content,
          source_type: sourceType,
          verification_status: 'pending_approval',
          academic_year: academicYear || null,
        },
        auth: true,
      });
      setTitle('');
      setContent('');
      await queryClient.invalidateQueries({ queryKey: ['admin-knowledge'] });
      notify({ title: 'Knowledge entry created (pending approval)', variant: 'success' });
    } catch (err) {
      notify({
        title: 'Creation failed',
        description: err instanceof Error ? err.message : 'Check fields.',
        variant: 'error',
      });
    }
  }

  async function approve(id: string) {
    await apiRequest(`/admin/knowledge/${id}/approve`, { method: 'POST', auth: true });
    await queryClient.invalidateQueries({ queryKey: ['admin-knowledge'] });
    notify({ title: 'Knowledge verified & published to AI retrieval', variant: 'success' });
  }

  async function archive(id: string) {
    await apiRequest(`/admin/knowledge/${id}/archive`, { method: 'POST', auth: true });
    await queryClient.invalidateQueries({ queryKey: ['admin-knowledge'] });
    notify({ title: 'Knowledge record archived', variant: 'info' });
  }

  if (isLoading) return <LoadingState label="Loading knowledge base..." />;
  const records = data?.records ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Knowledge Base Management</h1>
        <p className="text-sm text-slate-600">
          Only <strong>Verified</strong> records are used for factual live AI answers. Unverified
          and Demo-only entries are strictly excluded from factual claims.
        </p>
      </div>

      <Card className="p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Add Knowledge Record</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title *"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="school_profile">School Profile</option>
              <option value="classes">Classes</option>
              <option value="admissions">Admissions</option>
              <option value="fees">Fees</option>
              <option value="documents">Documents</option>
              <option value="timings">Timings</option>
              <option value="facilities">Facilities</option>
              <option value="transport">Transport</option>
              <option value="contact">Contact</option>
              <option value="academic_year">Academic Year</option>
              <option value="faqs">FAQs</option>
            </select>
            <select
              value={sourceType}
              onChange={(e) =>
                setSourceType(
                  e.target.value as 'directory_reported' | 'demo_only' | 'admin_verified',
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="admin_verified">Admin Verified</option>
              <option value="directory_reported">Directory Reported</option>
              <option value="demo_only">Demo Only</option>
            </select>
            <input
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="Academic Year (optional)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <textarea
            required
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Verified factual content..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <Button type="submit" size="sm">
            <Plus className="h-4 w-4" />
            Save Draft (Pending Approval)
          </Button>
        </form>
      </Card>

      <div className="space-y-3">
        {records.map((r) => (
          <Card key={r.id} className="p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-slate-900">{r.title}</h3>
                <VerificationBadge
                  kind={
                    r.verification_status === 'verified'
                      ? 'officially_verified'
                      : r.source_type === 'directory_reported'
                        ? 'directory_reported'
                        : r.source_type === 'demo_only'
                          ? 'demo_only'
                          : 'awaiting_verification'
                  }
                />
                <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                  {r.category} · {r.verification_status}
                </span>
              </div>
              <div className="flex gap-2">
                {r.verification_status !== 'verified' && (
                  <Button size="sm" variant="secondary" onClick={() => approve(r.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; Verify
                  </Button>
                )}
                {r.verification_status !== 'archived' && (
                  <Button size="sm" variant="outline" onClick={() => archive(r.id)}>
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </Button>
                )}
              </div>
            </div>
            <p className="text-sm text-slate-700">{r.content}</p>
            <p className="text-[11px] text-slate-500">
              Updated: {formatIST(r.updated_at)} · Last Verified: {formatIST(r.last_verified_at)} ·
              ID: <span className="font-mono">{r.id}</span>
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
