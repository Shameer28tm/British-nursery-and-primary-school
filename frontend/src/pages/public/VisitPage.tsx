import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest, IS_DEMO_MODE } from '../../lib/api';
import { useToast } from '../../hooks/useToast';
import { SchoolImage } from '../../components/SchoolImage';
import { Button, ErrorBanner, VerificationBadge } from '../../components/ui/primitives';
import { CampusVisit } from '../../types/api';

function tomorrowISO(): string {
  return new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
}

export function VisitPage() {
  const { notify } = useToast();
  const [visitDate, setVisitDate] = useState(tomorrowISO());
  const [selectedSlot, setSelectedSlot] = useState('');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [grade, setGrade] = useState('LKG');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bookedVisit, setBookedVisit] = useState<CampusVisit | null>(null);

  const availabilityQuery = useQuery({
    queryKey: ['visit-availability', visitDate],
    queryFn: () =>
      apiRequest<{
        demo_mode: boolean;
        date: string;
        timezone: string;
        slot_label: string;
        slots: Array<{ time_slot: string; available: boolean }>;
      }>(`/public/visits/availability?date=${encodeURIComponent(visitDate)}`),
  });

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedSlot) {
      setErrorMsg('Please select an available time slot.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ visit: CampusVisit; message: string }>('/public/visits/book', {
        method: 'POST',
        body: {
          parent_name: parentName,
          phone: phone.replace(/[\s\-().]/g, ''),
          interested_grade: grade,
          visit_date: visitDate,
          time_slot: selectedSlot,
          notes,
        },
      });
      setBookedVisit(res.visit);
      await availabilityQuery.refetch();
      notify({
        title: 'Campus visit booked',
        description: res.message,
        variant: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to book slot.';
      setErrorMsg(msg);
      notify({ title: 'Booking conflict or error', description: msg, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-cream-200 pb-8">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge kind={IS_DEMO_MODE ? 'demo_only' : 'officially_verified'} />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-navy-900">
            Book a Campus Visit
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            {IS_DEMO_MODE
              ? 'Choose a sample campus visit time slot in Asia/Kolkata (IST) for British Nursery & Primary School, Edalakudy. Double-booking conflicts are automatically prevented.'
              : 'Select an available campus visit slot in Asia/Kolkata (IST).'}
          </p>
        </div>
        <div className="lg:col-span-5">
          <SchoolImage
            src="/images/playground-campus.jpg"
            alt="Shaded outdoor junior school campus playground"
            aspectClassName="aspect-[16/10]"
            className="rounded-xl border border-cream-200 shadow-sm"
          />
        </div>
      </div>

      {bookedVisit ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 sm:p-8 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-serif text-xl font-semibold text-emerald-950">
                Campus Visit Slot Reserved {IS_DEMO_MODE ? '(DEMO MODE)' : ''}
              </h2>
              <p className="mt-1 text-sm text-emerald-900">
                Date: <strong>{bookedVisit.visit_date}</strong> · Slot:{' '}
                <strong>{bookedVisit.time_slot}</strong> ({bookedVisit.timezone})
              </p>
              <p className="text-xs text-emerald-800 mt-1">
                Reference ID: <span className="font-mono">{bookedVisit.id}</span> · Grade:{' '}
                {bookedVisit.interested_grade}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 bg-white"
                onClick={() => {
                  setBookedVisit(null);
                  setSelectedSlot('');
                }}
              >
                Book Another Demo Visit
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-cream-200 bg-white p-6 sm:p-8 shadow-sm">
          <form onSubmit={handleBook} className="space-y-6">
            {errorMsg && <ErrorBanner message={errorMsg} />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-navy-900" /> Preferred Date *
                  </span>
                </label>
                <input
                  type="date"
                  required
                  value={visitDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => {
                    setVisitDate(e.target.value);
                    setSelectedSlot('');
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Interested Grade
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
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
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-slate-700 inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-navy-900" />
                  Available Time Slots (IST) —{' '}
                  <span className="text-xs font-semibold text-amber-700">
                    {availabilityQuery.data?.slot_label ?? 'DEMO SAMPLE SLOTS'}
                  </span>
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {(availabilityQuery.data?.slots ?? []).map((s) => (
                  <button
                    key={s.time_slot}
                    type="button"
                    disabled={!s.available}
                    onClick={() => setSelectedSlot(s.time_slot)}
                    className={`rounded-lg border px-3 py-2.5 text-xs font-medium text-left transition-colors ${
                      !s.available
                        ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed line-through'
                        : selectedSlot === s.time_slot
                          ? 'border-navy-900 bg-navy-900 text-white'
                          : 'border-slate-300 bg-white text-slate-800 hover:border-navy-700'
                    }`}
                  >
                    <div>{s.time_slot}</div>
                    <div className="text-[10px] opacity-80">
                      {s.available ? 'Available' : 'Already Booked'}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Parent / Guardian Name *
                </label>
                <input
                  required
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="e.g. Meena Natarajan"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Mobile Number *
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit Indian mobile"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Visit Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any specific questions for your campus visit..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? 'Booking...' : 'Confirm Campus Visit Slot'}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
