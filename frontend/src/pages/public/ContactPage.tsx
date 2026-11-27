import { Link } from 'react-router-dom';
import { CalendarCheck, Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { EnquiryForm } from '../../components/EnquiryForm';
import { Button, LoadingState, VerificationBadge } from '../../components/ui/primitives';
import { useSchoolProfile } from '../../hooks/useSchoolProfile';

export function ContactPage() {
  const { data, isLoading } = useSchoolProfile();
  if (isLoading) return <LoadingState label="Loading contact details..." />;
  const school = data?.school;

  const mapQuery = encodeURIComponent(
    '53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil, Tamil Nadu 629002',
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <div className="border-b border-cream-200 pb-6">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-navy-900">
          Contact School Office
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
          Directory-reported address details are listed below. Official phone and email remain
          marked &ldquo;To be confirmed&rdquo; until supplied directly by school administration.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-cream-200 bg-white p-6 space-y-5 shadow-sm">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-navy-900 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-navy-900">Campus Address</p>
                  <VerificationBadge kind="directory_reported" />
                </div>
                <p className="text-sm text-slate-600">{school?.address}</p>
                <a
                  href={`https://www.openstreetmap.org/search?query=${mapQuery}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-brand-700 hover:underline"
                >
                  View Edalakudy, Kottar on Map <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-cream-200 pt-4">
              <Phone className="h-5 w-5 text-navy-900 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-navy-900">Official Phone</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  {school?.official_phone_verified && school.official_phone
                    ? school.official_phone
                    : 'To be confirmed'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-cream-200 pt-4">
              <Mail className="h-5 w-5 text-navy-900 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-navy-900">Official Email</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  {school?.official_email_verified && school.official_email
                    ? school.official_email
                    : 'To be confirmed'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-cream-200 pt-4">
              <Clock className="h-5 w-5 text-navy-900 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-navy-900">Office &amp; School Timings</p>
                <p className="mt-0.5 text-sm text-slate-600">
                  {school?.school_timings_verified && school.school_timings
                    ? school.school_timings
                    : 'Information to be confirmed by school administration.'}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-cream-200 bg-sage-50 p-6 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-navy-900">
              Quick Parent Actions
            </h2>
            <p className="text-xs text-slate-600">
              Schedule a sample campus visit in IST or ask a question in English, Tamil, or
              Tanglish.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link to="/visit">
                <Button size="sm">
                  <CalendarCheck className="h-4 w-4" />
                  Book a Campus Visit
                </Button>
              </Link>
              <Link to="/assistant">
                <Button size="sm" variant="outline" className="bg-white">
                  <MessageCircle className="h-4 w-4" />
                  Parent Helper
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-cream-200 bg-white p-6 sm:p-8 shadow-sm">
            <h2 className="font-serif text-xl font-semibold text-navy-900 mb-4">
              Send an Enquiry Message
            </h2>
            <EnquiryForm source="contact_form" submitLabel="Send Contact Enquiry" />
          </div>
        </div>
      </div>
    </div>
  );
}
