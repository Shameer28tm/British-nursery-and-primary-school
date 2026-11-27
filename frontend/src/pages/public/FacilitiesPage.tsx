import { SchoolImage } from '../../components/SchoolImage';
import { VerificationBadge } from '../../components/ui/primitives';

const DIRECTORY_INFRASTRUCTURE = [
  {
    area: 'Instructional Classrooms',
    detail: 'Private school building with 7 instructional classrooms reported in good condition.',
  },
  {
    area: 'Library & Books',
    detail: 'School library reported with approximately 600 books.',
  },
  {
    area: 'Playground & Outdoor Space',
    detail: 'Campus playground and pucca boundary wall noted in UDISE listing.',
  },
  {
    area: 'Drinking Water & Sanitation',
    detail: "Tap water drinking source and separate toilets (3 boys' and 3 girls' facilities).",
  },
  {
    area: 'Electricity & Computers',
    detail: 'Active electrical connection and 2 operational computers reported in directory sync.',
  },
];

const UNVERIFIED_AREAS = [
  'School Transport & Bus Routes',
  'Co-curricular & Activity Schedule',
  'Safety, Security & Campus Visitor Policy',
];

export function FacilitiesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-3">
          <div className="flex flex-wrap gap-2">
            <VerificationBadge kind="directory_reported" />
            <VerificationBadge kind="needs_confirmation" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-navy-900">
            Campus &amp; Facilities
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Infrastructure details below are drawn from public UDISE registry records
            (schools.org.in, UDISE 33300202904) and await current-year confirmation by school
            administration.
          </p>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-4">
          <SchoolImage
            src="/images/playground-campus.jpg"
            alt="Shaded outdoor junior school playground"
            aspectClassName="aspect-[4/3]"
            className="rounded-xl border border-cream-200"
          />
          <SchoolImage
            src="/images/early-learning.jpg"
            alt="Early childhood reading books and learning shelves"
            aspectClassName="aspect-[4/3]"
            className="rounded-xl border border-cream-200"
          />
        </div>
      </div>

      <section className="rounded-2xl border border-cream-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-200 pb-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-navy-900">
              Directory-Reported Infrastructure (schools.org.in / UDISE)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Subject to verification by British Nursery &amp; Primary School administration.
            </p>
          </div>
          <VerificationBadge kind="directory_reported" />
        </div>

        <dl className="divide-y divide-cream-200">
          {DIRECTORY_INFRASTRUCTURE.map((item) => (
            <div key={item.area} className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2">
              <dt className="sm:col-span-4 text-sm font-semibold text-navy-900">{item.area}</dt>
              <dd className="sm:col-span-8 text-sm text-slate-600">{item.detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-cream-200 bg-cream-100/60 p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-serif text-xl font-semibold text-navy-900">
            Additional Facilities &amp; Transport
          </h2>
          <VerificationBadge kind="awaiting_verification" />
        </div>
        <div className="divide-y divide-cream-200">
          {UNVERIFIED_AREAS.map((area) => (
            <div key={area} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-sm font-medium text-navy-900">{area}</span>
              <span className="text-sm text-slate-600">
                Information to be confirmed by school administration.
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
