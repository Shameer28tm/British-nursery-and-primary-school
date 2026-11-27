import { VerificationBadge } from '../../components/ui/primitives';

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
      <div className="border-b border-cream-200 pb-6">
        <VerificationBadge kind="awaiting_verification" />
        <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold text-navy-900">
          Privacy Notice (Demonstration Draft)
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Explains how parent enquiries would be processed if authorized and deployed by British
          Nursery &amp; Primary School administration.
        </p>
      </div>

      <div className="rounded-2xl border border-cream-200 bg-white p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed shadow-sm">
        <section>
          <h2 className="font-serif text-base font-semibold text-navy-900">
            1. Demonstration Mode Isolation
          </h2>
          <p className="mt-1">
            While running in Demo Mode, no real student records are collected, no external WhatsApp
            messages are sent, and all pre-loaded entries are synthetic demonstration records.
          </p>
        </section>
        <section>
          <h2 className="font-serif text-base font-semibold text-navy-900">2. Data Minimization</h2>
          <p className="mt-1">
            Only minimal parent contact details (name, phone number, interested grade, and optional
            child age) are requested to respond to admission enquiries or coordinate campus visits.
          </p>
        </section>
        <section>
          <h2 className="font-serif text-base font-semibold text-navy-900">
            3. Consent &amp; Opt-Out
          </h2>
          <p className="mt-1">
            Communication consent is recorded per channel. Parents may withdraw consent at any time,
            which automatically pauses scheduled follow-up reminders and suppresses outbound messages.
          </p>
        </section>
        <section>
          <h2 className="font-serif text-base font-semibold text-navy-900">
            4. Access Control &amp; Authorization
          </h2>
          <p className="mt-1">
            Parent enquiries and conversation logs are never exposed to unauthenticated public
            users and are protected by authenticated role-based access control and Row Level
            Security.
          </p>
        </section>
      </div>
    </div>
  );
}
