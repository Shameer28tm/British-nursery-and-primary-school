import { SchoolImage } from '../../components/SchoolImage';
import { LoadingState, VerificationBadge } from '../../components/ui/primitives';
import { useSchoolProfile } from '../../hooks/useSchoolProfile';
import { FactStatus } from '../../types/api';

function factBadgeKind(status: FactStatus) {
  switch (status) {
    case 'verified':
      return 'officially_verified' as const;
    case 'directory_reported':
      return 'directory_reported' as const;
    case 'needs_confirmation':
      return 'needs_confirmation' as const;
    case 'unverified':
      return 'awaiting_verification' as const;
  }
}

export function AboutPage() {
  const { data, isLoading } = useSchoolProfile();
  if (isLoading) return <LoadingState label="Loading school profile..." />;
  const school = data?.school;

  const editableSections = [
    { title: 'School Vision', verified: school?.vision_verified, content: school?.vision },
    { title: 'School Mission', verified: school?.mission_verified, content: school?.mission },
    {
      title: 'Teaching Approach',
      verified: school?.teaching_approach_verified,
      content: school?.teaching_approach,
    },
    { title: 'School History', verified: school?.history_verified, content: school?.history },
    {
      title: 'Management Information',
      verified: school?.management_info_verified,
      content: school?.management_info,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-12">
      {/* Header & Editorial Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge kind="directory_reported" />
            <VerificationBadge kind="awaiting_verification" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-navy-900">
            About {school?.school_name ?? 'British Nursery & Primary School'}
          </h1>
          <p className="text-slate-600 leading-relaxed">
            Located at {school?.address}, British Nursery &amp; Primary School (listed in public
            UDISE records as <em>BRITISH NPS EDALAKUDI</em>) was established in 1990 as an
            English-medium, co-educational primary institution with an attached pre-primary section.
          </p>
          <p className="text-sm text-slate-500">
            Every fact below distinguishes clearly between directory-reported registry data, items
            requiring confirmation, and official school-verified statements.
          </p>
        </div>

        <div className="lg:col-span-5">
          <SchoolImage
            src="/images/early-learning.jpg"
            alt="Early childhood picture books and learning display"
            aspectClassName="aspect-[4/3]"
            className="rounded-xl border border-cream-200 shadow-sm"
          />
        </div>
      </div>

      {/* Structured Source-Tracked School Facts Registry */}
      <section className="rounded-2xl border border-cream-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="border-b border-cream-200 pb-4 mb-2">
          <h2 className="font-serif text-xl font-semibold text-navy-900">
            School Information &amp; Verification Registry
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Sources inspected: schools.org.in (UDISE 33300202904) and public directory code 1018.
          </p>
        </div>

        <dl className="divide-y divide-cream-200">
          {(school?.directory_facts ?? []).map((fact) => (
            <div
              key={fact.key}
              className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-start"
            >
              <dt className="md:col-span-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {fact.label}
              </dt>
              <dd className="md:col-span-6 text-sm text-slate-800">{fact.value}</dd>
              <dd className="md:col-span-3 flex flex-col items-start md:items-end gap-1">
                <VerificationBadge kind={factBadgeKind(fact.status)} />
                <span className="text-[11px] text-slate-400 text-left md:text-right">
                  {fact.source}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Admin-Editable Vision / Mission / History Placeholders */}
      <section className="space-y-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-navy-900">
            School Philosophy &amp; Administration Notes
          </h2>
          <p className="text-sm text-slate-600">
            Editable by school administrators from the dashboard; kept blank of unverified claims
            until officially published.
          </p>
        </div>

        <div className="divide-y divide-cream-200 rounded-2xl border border-cream-200 bg-white px-6">
          {editableSections.map((sec) => (
            <div key={sec.title} className="py-5 flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="sm:w-64 shrink-0 space-y-1.5">
                <h3 className="font-serif text-base font-semibold text-navy-900">{sec.title}</h3>
                <VerificationBadge
                  kind={sec.verified ? 'officially_verified' : 'awaiting_verification'}
                />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {sec.verified && sec.content
                  ? sec.content
                  : 'Information to be confirmed by school administration.'}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
