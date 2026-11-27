import { Link } from 'react-router-dom';
import { CalendarCheck, FileText, IndianRupee } from 'lucide-react';
import { EnquiryForm } from '../../components/EnquiryForm';
import { Button, Card, VerificationBadge } from '../../components/ui/primitives';

export function AdmissionsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <VerificationBadge kind="awaiting_verification" />
          <VerificationBadge kind="demo_only" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900">Admissions Enquiry</h1>
        <p className="mt-2 text-sm text-slate-600 max-w-3xl">
          Submit your child&apos;s grade interest and contact details below. All school-specific
          admission policies, seat availability, and dates must be verified by school administration
          before going live.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              Parent Admission Enquiry Form
            </h2>
            <EnquiryForm source="website_form" />
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Admission Process</h3>
              <VerificationBadge kind="awaiting_verification" />
            </div>
            <p className="text-sm text-slate-600">
              Information to be confirmed by school administration. Typically includes enquiry
              registration, campus visit, and document verification once enabled by the school.
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <FileText className="h-4 w-4 text-navy-900" />
                Required Documents
              </span>
              <VerificationBadge kind="awaiting_verification" />
            </div>
            <p className="text-sm text-slate-600">
              Information to be confirmed by school administration. No unverified checklist is
              published here.
            </p>
          </Card>

          <Card className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <IndianRupee className="h-4 w-4 text-navy-900" />
                Fee Structure
              </span>
              <VerificationBadge kind="awaiting_verification" />
            </div>
            <p className="text-sm text-slate-600">
              Information to be confirmed by school administration. Estimated or historical
              third-party figures are intentionally excluded.
            </p>
          </Card>

          <Card className="p-5 bg-navy-900 text-white space-y-3">
            <h3 className="text-base font-semibold">Prefer to Visit the Campus?</h3>
            <p className="text-xs text-slate-300">
              Reserve a sample campus visit time slot in Asia/Kolkata (IST) and our demonstration
              CRM will log your preferred schedule.
            </p>
            <Link to="/visit" className="inline-block">
              <Button variant="secondary" size="sm">
                <CalendarCheck className="h-4 w-4" />
                Book a Campus Visit
              </Button>
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
