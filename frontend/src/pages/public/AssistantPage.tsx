import { ShieldCheck } from 'lucide-react';
import { AiChatExperience } from '../../components/AiChatExperience';
import { Card, VerificationBadge } from '../../components/ui/primitives';

export function AssistantPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <VerificationBadge kind="demo_only" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900">AI Admission Assistant</h1>
        <p className="mt-2 text-sm text-slate-600 max-w-3xl">
          Ask questions in English, தமிழ் (Tamil), or Tanglish. The assistant retrieves only
          verified knowledge base entries, avoids fabricating fees or policies, and offers instant
          human staff escalation when needed.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <AiChatExperience />
        </div>
        <div className="lg:col-span-4 space-y-4">
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-navy-900 font-semibold text-sm">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Factual Safeguards
            </div>
            <ul className="space-y-2 text-xs text-slate-600 list-disc pl-4">
              <li>Uses only admin-verified or directory-reported facts.</li>
              <li>Never quotes unconfirmed fees, seat availability, or school timings.</li>
              <li>Supports English, Tamil script, and Tamil-English (Tanglish).</li>
              <li>Allows one-click human staff handover at any point.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
