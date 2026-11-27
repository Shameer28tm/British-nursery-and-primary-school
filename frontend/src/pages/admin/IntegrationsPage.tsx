import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../hooks/useToast';
import { Button, Card, LoadingState } from '../../components/ui/primitives';
import { IntegrationStatusRecord } from '../../types/api';

const STATUS_BADGE: Record<IntegrationStatusRecord['status'], string> = {
  configured: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  not_configured: 'bg-amber-50 text-amber-800 border-amber-200',
  connection_failed: 'bg-rose-50 text-rose-700 border-rose-200',
  disabled: 'bg-slate-100 text-slate-700 border-slate-300',
};

const PROVIDER_LABELS: Record<IntegrationStatusRecord['provider'], string> = {
  supabase: 'Supabase PostgreSQL & Auth',
  openai: 'OpenAI API (Server-side)',
  n8n: 'n8n Automation Webhooks',
  whatsapp: 'WhatsApp Cloud API (Meta)',
  google_calendar: 'Google Calendar (Asia/Kolkata)',
};

export function IntegrationsPage() {
  const { notify } = useToast();
  const [testing, setTesting] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-integrations'],
    queryFn: () =>
      apiRequest<{ integrations: IntegrationStatusRecord[]; demo_mode: boolean }>(
        '/admin/integrations',
        { auth: true },
      ),
  });

  async function testConnection(provider: IntegrationStatusRecord['provider']) {
    setTesting(provider);
    try {
      const res = await apiRequest<{ ok: boolean; status: string; message: string }>(
        `/admin/integrations/${provider}/test`,
        { method: 'POST', auth: true },
      );
      await refetch();
      notify({
        title: `${PROVIDER_LABELS[provider]}: ${res.status}`,
        description: res.message,
        variant: res.ok ? 'success' : 'info',
      });
    } catch (err) {
      notify({
        title: 'Test failed',
        description: err instanceof Error ? err.message : 'Unable to test integration.',
        variant: 'error',
      });
    } finally {
      setTesting(null);
    }
  }

  if (isLoading) return <LoadingState label="Checking integration status..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">External Integrations</h1>
        <p className="text-sm text-slate-600">
          Secrets are stored strictly server-side in environment variables and are never exposed
          here. Integrations remain disabled until valid credentials are configured.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(data?.integrations ?? []).map((item) => (
          <Card key={item.provider} className="p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {PROVIDER_LABELS[item.provider]}
                </h2>
                <p className="mt-1 text-xs text-slate-600">{item.mode_note}</p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium uppercase ${
                  STATUS_BADGE[item.status]
                }`}
              >
                {item.status.replace('_', ' ')}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-xs text-slate-500">
                Enabled: <strong>{item.enabled ? 'Yes' : 'No'}</strong>
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={testing === item.provider}
                onClick={() => testConnection(item.provider)}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${testing === item.provider ? 'animate-spin' : ''}`}
                />
                Test Status
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
