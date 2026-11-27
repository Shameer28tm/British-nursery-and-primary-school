import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Save } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatIST } from '../../lib/utils';
import { useToast } from '../../hooks/useToast';
import { Button, Card, ConfirmDialog, LoadingState } from '../../components/ui/primitives';
import { AuditLog, SchoolSettings } from '../../types/api';

export function SettingsPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [aiModel, setAiModel] = useState('gpt-4o-mini');
  const [aiTemperature, setAiTemperature] = useState(0.2);
  const [confirmReset, setConfirmReset] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () =>
      apiRequest<{
        demo_mode: boolean;
        settings: SchoolSettings;
        audit_logs: AuditLog[];
      }>('/admin/settings', { auth: true }),
  });

  useEffect(() => {
    if (data?.settings) {
      setAiModel(data.settings.ai_model);
      setAiTemperature(data.settings.ai_temperature);
    }
  }, [data?.settings]);

  async function saveAiConfig(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/admin/school-profile', {
      method: 'PATCH',
      body: { ai_model: aiModel, ai_temperature: Number(aiTemperature) },
      auth: true,
    });
    await queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
    notify({ title: 'AI configuration updated', variant: 'success' });
  }

  async function handleDemoReset() {
    try {
      await apiRequest('/admin/demo/reset', { method: 'POST', auth: true });
      setConfirmReset(false);
      await queryClient.invalidateQueries();
      notify({ title: 'Demo data reset to synthetic baseline', variant: 'success' });
    } catch (err) {
      notify({
        title: 'Reset failed',
        description: err instanceof Error ? err.message : 'Only available in Demo Mode.',
        variant: 'error',
      });
    }
  }

  if (isLoading || !data) return <LoadingState label="Loading settings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">System Settings &amp; Audit Logs</h1>
        <p className="text-sm text-slate-600">
          Configure AI model parameters, review security audit logs, or reset demo data.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-semibold text-slate-900 mb-4">AI Model Configuration</h2>
          <form onSubmit={saveAiConfig} className="space-y-4 text-sm">
            <div>
              <label className="block font-medium text-slate-700 mb-1">OpenAI Model</label>
              <select
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              >
                <option value="gpt-4o-mini">gpt-4o-mini (Recommended low-latency)</option>
                <option value="gpt-4o">gpt-4o</option>
                <option value="gpt-4.1-mini">gpt-4.1-mini</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Temperature ({aiTemperature})
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={aiTemperature}
                onChange={(e) => setAiTemperature(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <Button type="submit">
              <Save className="h-4 w-4" />
              Save AI Settings
            </Button>
          </form>
        </Card>

        {data.demo_mode && (
          <Card className="p-6 border-amber-200 bg-amber-50/50 space-y-3">
            <h2 className="text-base font-semibold text-amber-950">Demo Mode Controls</h2>
            <p className="text-sm text-amber-900">
              Reset the isolated demonstration dataset back to the initial synthetic seed records.
              Production databases cannot be reset through this endpoint.
            </p>
            <Button variant="danger" onClick={() => setConfirmReset(true)}>
              <RotateCcw className="h-4 w-4" />
              Reset Demo Data
            </Button>
          </Card>
        )}
      </div>

      <Card className="p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Recent Security Audit Trail</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs divide-y divide-slate-200">
            <thead className="bg-slate-50 text-left font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2">Timestamp (IST)</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.audit_logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-3 py-2 text-slate-600">{formatIST(log.created_at)}</td>
                  <td className="px-3 py-2 text-slate-800">{log.actor_email ?? 'System'}</td>
                  <td className="px-3 py-2 font-mono text-navy-900">{log.action}</td>
                  <td className="px-3 py-2 text-slate-600">{log.entity_type}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Demonstration Dataset?"
        description="This clears demo edits, test leads, and demo visits created in this session and restores the synthetic baseline."
        confirmLabel="Reset Demo Data"
        danger
        onConfirm={handleDemoReset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
