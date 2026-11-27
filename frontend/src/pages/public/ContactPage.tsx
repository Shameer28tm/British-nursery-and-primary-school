import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { EnquiryForm } from '../../components/EnquiryForm';
import { Card, LoadingState, VerificationBadge } from '../../components/ui/primitives';
import { useSchoolProfile } from '../../hooks/useSchoolProfile';

export function ContactPage() {
  const { data, isLoading } = useSchoolProfile();
  if (isLoading) return <LoadingState label="Loading contact details..." />;
  const school = data?.school;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Contact School Office</h1>
        <p className="mt-2 text-sm text-slate-600">
          Directory-reported address details are displayed below. Phone and email remain marked
          &ldquo;To be confirmed&rdquo; until supplied by school administration.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-navy-900 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">Campus Address</p>
                  <VerificationBadge kind="directory_reported" />
                </div>
                <p className="mt-1 text-sm text-slate-600">{school?.address}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-navy-900 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Official Phone</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  {school?.official_phone_verified && school.official_phone
                    ? school.official_phone
                    : 'To be confirmed'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-navy-900 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Official Email</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  {school?.official_email_verified && school.official_email
                    ? school.official_email
                    : 'To be confirmed'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-navy-900 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Office &amp; School Timings</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  {school?.school_timings_verified && school.school_timings
                    ? school.school_timings
                    : 'Information to be confirmed by school administration.'}
                </p>
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Send a Message</h2>
            <EnquiryForm source="contact_form" submitLabel="Send Contact Enquiry" />
          </Card>
        </div>
      </div>
    </div>
  );
}
