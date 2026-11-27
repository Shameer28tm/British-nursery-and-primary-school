import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Send, UserCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatIST } from '../../lib/utils';
import { useToast } from '../../hooks/useToast';
import { Button, Card, EmptyState, LoadingState } from '../../components/ui/primitives';
import { Conversation, Message } from '../../types/api';

export function ConversationsPage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [replyText, setReplyText] = useState('');
  const [internalNoteMode, setInternalNoteMode] = useState(false);

  const listQuery = useQuery({
    queryKey: ['admin-conversations', search, channelFilter],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (channelFilter) qs.set('channel', channelFilter);
      return apiRequest<{ conversations: Conversation[] }>(
        `/admin/conversations?${qs.toString()}`,
        { auth: true },
      );
    },
  });

  const activeId = selectedId ?? listQuery.data?.conversations[0]?.id ?? null;

  const detailQuery = useQuery({
    queryKey: ['admin-conversation-detail', activeId],
    queryFn: () =>
      apiRequest<{ conversation: Conversation; messages: Message[] }>(
        `/admin/conversations/${activeId}`,
        { auth: true },
      ),
    enabled: Boolean(activeId),
  });

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !replyText.trim()) return;
    try {
      await apiRequest(`/admin/conversations/${activeId}/messages`, {
        method: 'POST',
        body: { content: replyText, is_internal_note: internalNoteMode },
        auth: true,
      });
      setReplyText('');
      await queryClient.invalidateQueries({ queryKey: ['admin-conversation-detail', activeId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-conversations'] });
      notify({
        title: internalNoteMode ? 'Internal note saved' : 'Reply recorded',
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Message failed',
        description: err instanceof Error ? err.message : 'Unable to send reply.',
        variant: 'error',
      });
    }
  }

  async function updateConv(patch: Partial<Conversation>) {
    if (!activeId) return;
    await apiRequest(`/admin/conversations/${activeId}`, {
      method: 'PATCH',
      body: patch,
      auth: true,
    });
    await queryClient.invalidateQueries({ queryKey: ['admin-conversation-detail', activeId] });
    await queryClient.invalidateQueries({ queryKey: ['admin-conversations'] });
    notify({ title: 'Conversation updated', variant: 'success' });
  }

  if (listQuery.isLoading) return <LoadingState label="Loading conversation inbox..." />;

  const conversations = listQuery.data?.conversations ?? [];
  const activeConv = detailQuery.data?.conversation;
  const messages = detailQuery.data?.messages ?? [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Conversation Inbox</h1>
        <p className="text-sm text-slate-600">
          Timestamps stored in UTC and displayed in Asia/Kolkata (IST). Simulated messages carry a
          visible DEMO label.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-4 p-4 space-y-3">
          <div className="flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search parent..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
            >
              <option value="">All</option>
              <option value="website">Website</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
          </div>

          <div className="space-y-2 max-h-[540px] overflow-y-auto">
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No conversations found.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left rounded-lg border p-3 transition-colors ${
                    c.id === activeId
                      ? 'border-navy-900 bg-brand-50/60'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {c.parent_display_name}
                    </span>
                    {c.unread_count > 0 && (
                      <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {c.unread_count}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                    <span className="uppercase font-medium">{c.channel}</span>
                    <span>· {c.ownership.toUpperCase()}</span>
                    {c.is_demo && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        DEMO
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-8 p-5 flex flex-col min-h-[560px]">
          {!activeConv ? (
            <EmptyState
              title="Select a conversation"
              description="Choose a parent thread on the left to view full message history."
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">
                      {activeConv.parent_display_name}
                    </h2>
                    {activeConv.is_demo && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        DEMO CHANNEL
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    Channel: {activeConv.channel} · Ownership: {activeConv.ownership} · Status:{' '}
                    {activeConv.status}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => updateConv({ ownership: 'human', status: 'handover_requested' })}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Take Over (Human)
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateConv({ status: activeConv.status === 'closed' ? 'open' : 'closed' })
                    }
                  >
                    {activeConv.status === 'closed' ? 'Reopen' : 'Close'}
                  </Button>
                </div>
              </div>

              {activeConv.internal_notes && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                  <strong>Internal Note:</strong> {activeConv.internal_notes}
                </div>
              )}

              <div className="flex-1 overflow-y-auto py-4 space-y-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3 text-sm ${
                      m.sender_type === 'staff'
                        ? 'bg-navy-900 text-white border-navy-800 ml-8'
                        : m.sender_type === 'parent'
                          ? 'bg-white border-slate-200 mr-8'
                          : 'bg-slate-50 border-slate-200 mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] opacity-75 mb-1">
                      <span className="font-semibold uppercase">
                        {m.sender_type} {m.is_demo ? '· DEMO' : ''}
                      </span>
                      <span>{formatIST(m.created_at)}</span>
                    </div>
                    <p>{m.content}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={sendReply} className="border-t border-slate-200 pt-3 space-y-2">
                <div className="flex items-center gap-3 text-xs">
                  <label className="inline-flex items-center gap-1.5 text-slate-700">
                    <input
                      type="checkbox"
                      checked={internalNoteMode}
                      onChange={(e) => setInternalNoteMode(e.target.checked)}
                    />
                    <Lock className="h-3 w-3" />
                    Save as internal staff note (not sent to parent)
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      internalNoteMode
                        ? 'Add private staff note...'
                        : activeConv.channel === 'whatsapp'
                          ? 'Record reply (DEMO mode suppresses external WhatsApp delivery)...'
                          : 'Type staff reply...'
                    }
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <Button type="submit" disabled={!replyText.trim()}>
                    <Send className="h-4 w-4" />
                    {internalNoteMode ? 'Save Note' : 'Send'}
                  </Button>
                </div>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
