import { Link } from 'react-router-dom';
import { CalendarCheck, FileText, IndianRupee, MessageCircle } from 'lucide-react';
import { EnquiryForm } from '../../components/EnquiryForm';
import { SchoolImage } from '../../components/SchoolImage';
import { Button, VerificationBadge } from '../../components/ui/primitives';

export function AdmissionsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-cream-200 pb-8">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge kind="awaiting_verification" />
            <VerificationBadge kind="demo_only" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-navy-900">
            Admissions Enquiry
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
            Share your child&apos;s age, preferred class, and contact number below. Our school
            admissions desk will review your enquiry and follow up with confirmed availability,
            dates, and requirements.
          </p>
        </div>
        <div className="lg:col-span-5">
          <SchoolImage
            src="/images/reading-library.jpg"
            alt="Wooden READ blocks in a primary school learning setting"
            aspectClassName="aspect-[16/10]"
            className="rounded-xl border border-cream-200 shadow-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-cream-200 bg-white p-6 sm:p-8 shadow-sm">
            <h2 className="font-serif text-xl font-semibold text-navy-900 mb-1">
              Parent Admission Enquiry Form
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Submitting here does not represent a final admission decision; school management
              confirms seat availability per grade.
            </p>
            <EnquiryForm source="website_form" />
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="divide-y divide-cream-200 rounded-2xl border border-cream-200 bg-white px-6">
            <div className="py-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-navy-900">Admission Process</h3>
                <VerificationBadge kind="awaiting_verification" />
              </div>
              <p className="text-sm text-slate-600">
                Information to be confirmed by school administration.
              </p>
            </div>

            <div className="py-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                  <FileText className="h-4 w-4" />
                  Required Documents
                </span>
                <VerificationBadge kind="awaiting_verification" />
              </div>
              <p className="text-sm text-slate-600">
                Information to be confirmed by school administration.
              </p>
            </div>

            <div className="py-5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900">
                  <IndianRupee className="h-4 w-4" />
                  Fee Structure
                </span>
                <VerificationBadge kind="awaiting_verification" />
              </div>
              <p className="text-sm text-slate-600">
                Information to be confirmed by school administration. Third-party fee estimates are
                excluded.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-navy-900 p-6 text-white space-y-4">
            <h3 className="font-serif text-lg font-semibold">Visit or Ask Before Applying</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Prefer to see the campus in Edalakudy first, or have a quick question in English,
              Tamil, or Tanglish?
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link to="/visit">
                <Button variant="secondary" size="sm">
                  <CalendarCheck className="h-4 w-4" />
                  Book a Campus Visit
                </Button>
              </Link>
              <Link to="/assistant">
                <Button
                  variant="outline"
                  size="sm"
                  className="border-slate-500 bg-transparent text-white hover:bg-navy-800"
                >
                  <MessageCircle className="h-4 w-4" />
                  Parent Helper
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
