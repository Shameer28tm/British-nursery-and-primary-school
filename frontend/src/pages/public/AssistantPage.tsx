import { ShieldCheck } from 'lucide-react';
import { AiChatExperience } from '../../components/AiChatExperience';
import { VerificationBadge } from '../../components/ui/primitives';

export function AssistantPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
      <div className="border-b border-cream-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <VerificationBadge kind="demo_only" />
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-navy-900">
          Parent Admissions Helper
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl">
          Ask questions in English, தமிழ் (Tamil), or Tanglish. Replies come only from verified
          or directory-reported school records—never invented fees or unconfirmed promises—with
          instant escalation to school staff whenever needed.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8">
          <AiChatExperience />
        </div>
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-cream-200 bg-white p-6 space-y-3 shadow-sm">
            <div className="flex items-center gap-2 text-navy-900 font-semibold text-sm">
              <ShieldCheck className="h-4 w-4 text-sage-700" />
              How We Keep Answers Accurate
            </div>
            <ul className="space-y-2.5 text-xs text-slate-600 list-disc pl-4 leading-relaxed">
              <li>Uses only admin-verified or UDISE directory-reported facts.</li>
              <li>Never guesses fee amounts, open seats, or official timings.</li>
              <li>Understands English, Tamil script, and Tanglish naturally.</li>
              <li>Lets you request a direct staff callback in one click.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
