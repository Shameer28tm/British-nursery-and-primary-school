import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, MapPin, MessageCircle } from 'lucide-react';
import { AiChatExperience } from '../../components/AiChatExperience';
import { SchoolImage } from '../../components/SchoolImage';
import { Button, VerificationBadge } from '../../components/ui/primitives';
import { useSchoolProfile } from '../../hooks/useSchoolProfile';

export function HomePage() {
  const { data } = useSchoolProfile();
  const school = data?.school;

  return (
    <div>
      {/* Editorial Hero Composition */}
      <section className="relative bg-white border-b border-cream-200">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <VerificationBadge kind="directory_reported" />
                <span className="text-xs font-medium text-slate-600">
                  UDISE 33300202904 · Est. 1990 (Directory)
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-navy-900 leading-[1.15]">
                Building a Strong Foundation for Every Child
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                British Nursery &amp; Primary School serves young learners in Edalakudy, Kottar,
                Nagercoil. Listed in public school directories as an English-medium, co-educational
                nursery and primary school from Pre-Primary through Class 5.
              </p>

              <div className="flex items-start gap-2.5 text-sm text-slate-700 border-l-2 border-amber-500 pl-3">
                <MapPin className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  {school?.address ??
                    '53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil, Tamil Nadu, India - 629002'}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link to="/admissions">
                  <Button size="lg">
                    Make an Admission Enquiry
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/visit">
                  <Button size="lg" variant="outline" className="border-slate-300">
                    <CalendarCheck className="h-4 w-4 text-navy-900" />
                    Book a Campus Visit
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <SchoolImage
                src="/images/classroom-learning.jpg"
                alt="Bright primary school classroom tables, alphabet wall frieze, and welcoming whiteboard"
                aspectClassName="aspect-[4/3]"
                className="rounded-2xl shadow-md border border-cream-200"
                priority
                caption="Warm primary learning space illustration. Official campus photographs are pending from school management."
              />
            </div>
          </div>
        </div>
      </section>

      {/* Factual School Snapshot Band */}
      <section className="bg-navy-900 text-cream-50 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-navy-700">
            <div>
              <p className="text-xs uppercase tracking-widest text-amber-300 font-semibold">
                Public Directory Snapshot
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-white">
                Welcome to {school?.school_name ?? 'British Nursery & Primary School'}
              </h2>
            </div>
            <p className="text-xs text-slate-300 max-w-md">
              Discover a supportive learning environment for young learners. Details below reflect
              UDISE / public directory records pending school administration verification.
            </p>
          </div>

          <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm">
            <div>
              <dt className="text-xs text-slate-400">Established (Directory)</dt>
              <dd className="mt-1 font-serif text-xl font-semibold text-white">1990</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Classes Listed</dt>
              <dd className="mt-1 font-serif text-xl font-semibold text-white">
                Pre-Primary – Class 5
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Medium &amp; Type</dt>
              <dd className="mt-1 font-serif text-xl font-semibold text-white">
                English · Co-Ed
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Official Phone &amp; Fees</dt>
              <dd className="mt-1 text-sm font-medium text-amber-200">
                {school?.official_phone_verified && school.official_phone
                  ? school.official_phone
                  : 'To be confirmed by school'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Editorial Story & School Life Spread */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <SchoolImage
              src="/images/early-learning.jpg"
              alt="Children's reading corner with English picture books and alphabet chart"
              aspectClassName="aspect-[16/10]"
              className="rounded-xl border border-cream-200 shadow-sm"
            />
          </div>
          <div className="lg:col-span-6 order-1 lg:order-2 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">
              Early Years &amp; Primary Learning
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-navy-900">
              Thoughtful beginnings from Nursery through Class 5
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Public directory listings record an attached pre-primary section alongside Classes 1
              through 5, supported by a library collection and dedicated classroom spaces in
              Edalakudy, Kottar.
            </p>
            <p className="text-sm text-slate-500">
              Whether admissions are currently open for a specific grade is confirmed directly by
              school administration upon enquiry.
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-sm font-medium">
              <Link
                to="/classes"
                className="inline-flex items-center gap-1.5 text-navy-900 underline decoration-amber-500 underline-offset-4 hover:text-brand-700"
              >
                Explore listed classes <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 text-slate-700 hover:text-navy-900"
              >
                Read full school profile <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* School Life Visual Mosaic (Varied, Editorial) */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                School Life &amp; Environment
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-navy-900">
                Reading, creativity, and outdoor play
              </h2>
            </div>
            <Link
              to="/facilities"
              className="text-sm font-medium text-navy-900 hover:underline underline-offset-4"
            >
              View facility records →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-5 space-y-3">
              <SchoolImage
                src="/images/reading-library.jpg"
                alt="Wooden blocks spelling READ in a bright early-literacy setting"
                aspectClassName="aspect-[4/3]"
                className="rounded-xl border border-cream-200"
              />
              <h3 className="font-serif text-lg font-semibold text-navy-900">
                Foundational Reading &amp; Language
              </h3>
              <p className="text-sm text-slate-600">
                Directory records note a school library with 600 books supporting early English
                literacy and reading habits.
              </p>
            </div>

            <div className="md:col-span-4 space-y-3">
              <SchoolImage
                src="/images/creative-art.jpg"
                alt="Vibrant colouring pencils arranged for art and creative expression"
                aspectClassName="aspect-[4/3]"
                className="rounded-xl border border-cream-200"
              />
              <h3 className="font-serif text-lg font-semibold text-navy-900">
                Creative Expression
              </h3>
              <p className="text-sm text-slate-600">
                Hands-on drawing, craft, and classroom activities tailored for nursery and primary
                ages.
              </p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <SchoolImage
                src="/images/playground-campus.jpg"
                alt="Shaded outdoor junior school playground surrounded by trees"
                aspectClassName="aspect-[4/3] md:aspect-[3/4]"
                className="rounded-xl border border-cream-200"
              />
              <h3 className="font-serif text-lg font-semibold text-navy-900">
                Outdoor Play Area
              </h3>
              <p className="text-sm text-slate-600">
                UDISE records note a school playground and a walled campus environment.
              </p>
            </div>
          </div>
        </div>

        {/* Helpful Admissions Desk & Parent Q&A */}
        <div className="rounded-2xl border border-cream-200 bg-white p-6 sm:p-8 lg:p-10 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-sage-50 border border-sage-100 px-3 py-1 text-xs font-medium text-sage-700">
                <MessageCircle className="h-3.5 w-3.5" />
                Parent Help Desk · English, தமிழ் &amp; Tanglish
              </div>
              <h2 className="font-serif text-2xl font-semibold text-navy-900">
                Have a question before visiting?
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Ask about classes, location, or how to request a campus tour in English, Tamil, or
                Tanglish. For unconfirmed details such as fees or office hours, we register your
                enquiry so a staff member can respond personally.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link to="/assistant">
                  <Button variant="secondary" size="sm">
                    Open Full Chat Page
                  </Button>
                </Link>
                <Link to="/contact">
                  <Button variant="outline" size="sm">
                    Contact School Office
                  </Button>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-7">
              <AiChatExperience compact />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
