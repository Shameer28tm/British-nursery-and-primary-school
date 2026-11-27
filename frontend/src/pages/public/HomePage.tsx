import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  ClipboardList,
  MapPin,
  Phone,
  School,
} from 'lucide-react';
import { AiChatExperience } from '../../components/AiChatExperience';
import { Button, Card, VerificationBadge } from '../../components/ui/primitives';
import { useSchoolProfile } from '../../hooks/useSchoolProfile';

export function HomePage() {
  const { data } = useSchoolProfile();
  const school = data?.school;

  return (
    <div>
      {/* Hero */}
      <section className="bg-navy-900 text-white border-b border-navy-800">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <VerificationBadge kind="directory_reported" />
                <VerificationBadge kind="demo_only" />
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
                Welcome to British Nursery &amp; Primary School
              </h1>
              <p className="text-lg text-slate-200 max-w-2xl">
                Discover a supportive learning environment for young learners.
              </p>
              <div className="flex items-start gap-2.5 text-sm text-slate-300">
                <MapPin className="h-4 w-4 text-brand-200 shrink-0 mt-1" />
                <span>
                  {school?.address ??
                    '53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil, Tamil Nadu, India - 629002'}{' '}
                  (Directory Code: {school?.directory_school_code ?? '1018'})
                </span>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/admissions">
                  <Button size="lg" className="bg-brand-600 hover:bg-brand-500 text-white">
                    <ClipboardList className="h-4 w-4" />
                    Submit Admission Enquiry
                  </Button>
                </Link>
                <Link to="/visit">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-slate-400 bg-transparent text-white hover:bg-navy-800"
                  >
                    <CalendarCheck className="h-4 w-4" />
                    Book a Campus Visit
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Card className="bg-white/95 p-6 text-slate-900">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-navy-900">
                    School Identification Summary
                  </span>
                  <VerificationBadge kind="directory_reported" />
                </div>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">School Name</dt>
                    <dd className="font-semibold text-slate-900">
                      {school?.school_name ?? 'British Nursery & Primary School'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Category &amp; Directory Code</dt>
                    <dd className="text-slate-800">
                      {school?.school_category ?? 'Nursery & Primary School'} · Code{' '}
                      {school?.directory_school_code ?? '1018'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Official Phone / Email</dt>
                    <dd className="text-slate-600">
                      {school?.official_phone_verified && school.official_phone
                        ? school.official_phone
                        : 'To be confirmed by school administration'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Current Academic Year &amp; Fees</dt>
                    <dd className="text-slate-600">
                      Information to be confirmed by school administration.
                    </dd>
                  </div>
                </dl>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Introduction & Classes */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6">
            <School className="h-6 w-6 text-navy-900" />
            <h2 className="mt-3 text-lg font-semibold text-slate-900">School Introduction</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              This portal demonstrates how British Nursery &amp; Primary School (Kottar, Nagercoil)
              can streamline parent enquiries, multilingual AI guidance, and campus visit scheduling
              while preserving factual transparency.
            </p>
            <Link
              to="/about"
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
            >
              View verified school profile <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>

          <Card className="p-6">
            <ClipboardList className="h-6 w-6 text-navy-900" />
            <h2 className="mt-3 text-lg font-semibold text-slate-900">Listed Class Levels</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Initial directory-based demo classes cover LKG, UKG, and Classes 1 to 5. Seat
              availability for each grade is subject to confirmation by school administration.
            </p>
            <Link
              to="/classes"
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
            >
              Explore class structure <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>

          <Card className="p-6">
            <Phone className="h-6 w-6 text-navy-900" />
            <h2 className="mt-3 text-lg font-semibold text-slate-900">Contact &amp; Campus Visits</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Parents can submit an online enquiry or request a sample campus visit slot in
              Asia/Kolkata (IST) timezone. Official contact numbers await school confirmation.
            </p>
            <Link
              to="/contact"
              className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
            >
              Contact school office <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Card>
        </div>

        {/* AI Assistant Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <Bot className="h-3.5 w-3.5" />
              Multilingual AI Receptionist Preview
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              Ask Questions in English, Tamil, or Tanglish
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Parents can ask about LKG/UKG classes, campus visit scheduling, or request a callback.
              When official details such as fees or timings are not yet verified by school
              management, the assistant clearly informs the parent instead of guessing.
            </p>
            <Link to="/assistant">
              <Button variant="secondary" className="mt-2">
                Open Full-Page AI Assistant
              </Button>
            </Link>
          </div>
          <div className="lg:col-span-7">
            <AiChatExperience compact />
          </div>
        </div>
      </section>
    </div>
  );
}
