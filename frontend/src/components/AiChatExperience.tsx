import React, { useState } from 'react';
import { Bot, Languages, PhoneForwarded, Send, UserCheck } from 'lucide-react';
import { apiRequest, IS_DEMO_MODE } from '../lib/api';
import { useToast } from '../hooks/useToast';
import { LanguageCode } from '../types/api';
import { Button } from './ui/primitives';

interface ChatTurn {
  id: string;
  sender: 'parent' | 'ai' | 'system';
  text: string;
  language: LanguageCode;
  knowledgeCount?: number;
  handoverRecommended?: boolean;
}

const QUICK_PROMPTS: Array<{ label: string; lang: LanguageCode; text: string }> = [
  { label: 'LKG admission available?', lang: 'en', text: 'Is LKG admission available?' },
  { label: 'What classes are offered?', lang: 'en', text: 'What classes are offered?' },
  { label: 'What are the school fees?', lang: 'en', text: 'What are the school fees?' },
  { label: 'தமிழ் (UKG சேர்க்கை)', lang: 'ta', text: 'UKG சேர்க்கை விவரங்கள் மற்றும் பள்ளி நேரம் என்ன?' },
  { label: 'Tanglish (Visit & Fees)', lang: 'tanglish', text: 'Campus visit eppo pannalam? Fees evlo sollunga.' },
];

export function AiChatExperience({ compact = false }: { compact?: boolean }) {
  const { notify } = useToast();
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showHandoverForm, setShowHandoverForm] = useState(false);
  const [handoverName, setHandoverName] = useState('');
  const [handoverPhone, setHandoverPhone] = useState('');
  const [handoverSent, setHandoverSent] = useState(false);

  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      sender: 'ai',
      language: 'en',
      text: 'Welcome to British Nursery & Primary School AI Admissions Receptionist. Ask about listed classes (LKG–Class 5), campus visits, or admissions in English, தமிழ், or Tanglish. Unverified school policies are clearly flagged for administration confirmation.',
    },
  ]);

  async function sendMessage(textToSend: string, langOverride?: LanguageCode) {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const activeLang = langOverride ?? language;
    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      sender: 'parent',
      text: trimmed,
      language: activeLang,
    };
    setMessages((prev) => [...prev, userTurn]);
    setInput('');
    setSending(true);

    try {
      const res = await apiRequest<{
        demo_mode: boolean;
        conversation_id: string;
        ai_response: {
          reply: string;
          detected_language: LanguageCode;
          knowledge_record_ids: string[];
          handover_recommended: boolean;
        };
      }>('/public/chat', {
        method: 'POST',
        body: {
          conversation_id: conversationId,
          message: trimmed,
          language_hint: activeLang,
        },
      });
      setConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'ai',
          text: res.ai_response.reply,
          language: res.ai_response.detected_language,
          knowledgeCount: res.ai_response.knowledge_record_ids.length,
          handoverRecommended: res.ai_response.handover_recommended,
        },
      ]);
    } catch (err) {
      notify({
        title: 'Unable to send message',
        description: err instanceof Error ? err.message : 'Please try again.',
        variant: 'error',
      });
    } finally {
      setSending(false);
    }
  }

  async function submitHandover(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest<{ conversation_id: string; message: string }>('/public/handover', {
        method: 'POST',
        body: {
          conversation_id: conversationId,
          parent_name: handoverName,
          phone: handoverPhone,
          preferred_language: language,
          reason: 'Parent requested staff callback from AI assistant.',
        },
      });
      setConversationId(res.conversation_id);
      setHandoverSent(true);
      setShowHandoverForm(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          sender: 'system',
          language,
          text: 'Your details have been handed over to the school administration queue.',
        },
      ]);
      notify({
        title: 'Staff handover registered',
        description: res.message,
        variant: 'success',
      });
    } catch (err) {
      notify({
        title: 'Handover failed',
        description: err instanceof Error ? err.message : 'Check phone number and try again.',
        variant: 'error',
      });
    }
  }

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-navy-900 px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
            <Bot className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold">AI Admissions Receptionist</p>
            <p className="text-[11px] text-slate-300">
              {IS_DEMO_MODE ? 'DEMO MODE — Synthetic / Directory Safe' : 'Verified Knowledge Only'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Languages className="h-3.5 w-3.5 text-slate-300" />
          <select
            aria-label="Preferred chat language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="rounded border border-navy-700 bg-navy-800 px-2 py-1 text-xs text-white focus:outline-none"
          >
            <option value="en">English</option>
            <option value="ta">தமிழ் (Tamil)</option>
            <option value="tanglish">Tanglish</option>
          </select>
        </div>
      </div>

      <div
        className={`flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 ${
          compact ? 'h-72' : 'h-[430px]'
        }`}
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${
              m.sender === 'parent'
                ? 'items-end'
                : m.sender === 'system'
                  ? 'items-center'
                  : 'items-start'
            }`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                m.sender === 'parent'
                  ? 'bg-navy-900 text-white'
                  : m.sender === 'system'
                    ? 'bg-amber-50 text-amber-900 border border-amber-200 text-xs'
                    : 'bg-white text-slate-800 border border-slate-200 shadow-sm'
              }`}
            >
              <p>{m.text}</p>
              {m.sender === 'ai' && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                  <span>Lang: {m.language.toUpperCase()}</span>
                  {typeof m.knowledgeCount === 'number' && m.knowledgeCount > 0 && (
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                      {m.knowledgeCount} verified record(s)
                    </span>
                  )}
                  {m.handoverRecommended && !handoverSent && (
                    <button
                      type="button"
                      onClick={() => setShowHandoverForm(true)}
                      className="inline-flex items-center gap-1 font-medium text-brand-700 underline"
                    >
                      <PhoneForwarded className="h-3 w-3" />
                      Speak with staff
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {sending && (
          <div className="text-xs text-slate-500 italic">AI receptionist is checking verified school records...</div>
        )}
      </div>

      <div className="border-t border-slate-200 bg-white px-3 py-2 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp.label}
            type="button"
            onClick={() => {
              setLanguage(qp.lang);
              void sendMessage(qp.text, qp.lang);
            }}
            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700 hover:border-brand-200 transition-colors"
          >
            {qp.label}
          </button>
        ))}
      </div>

      {showHandoverForm && (
        <form onSubmit={submitHandover} className="border-t border-amber-200 bg-amber-50 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-amber-900">
              Request Staff Callback (Human Handover)
            </p>
            <button
              type="button"
              onClick={() => setShowHandoverForm(false)}
              className="text-xs text-amber-700 hover:underline"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              required
              placeholder="Parent name"
              value={handoverName}
              onChange={(e) => setHandoverName(e.target.value)}
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <input
              required
              placeholder="10-digit Indian mobile"
              value={handoverPhone}
              onChange={(e) => setHandoverPhone(e.target.value)}
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
          <Button type="submit" size="sm">
            <UserCheck className="h-3.5 w-3.5" />
            Request Staff Callback
          </Button>
        </form>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about LKG/UKG, campus visits, or school info..."
          aria-label="Ask AI admissions assistant"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
        />
        <Button type="submit" disabled={sending || !input.trim()} size="md">
          <Send className="h-4 w-4" />
          <span className="sr-only sm:not-sr-only">Send</span>
        </Button>
      </form>
    </div>
  );
}
