import { Card, LoadingState, VerificationBadge } from '../../components/ui/primitives';
import { useSchoolProfile } from '../../hooks/useSchoolProfile';

export function AboutPage() {
  const { data, isLoading } = useSchoolProfile();

  if (isLoading) return <LoadingState label="Loading school profile..." />;
  const school = data?.school;

  const editableSections = [
    {
      title: 'School Vision',
      verified: school?.vision_verified,
      content: school?.vision,
    },
    {
      title: 'School Mission',
      verified: school?.mission_verified,
      content: school?.mission,
    },
    {
      title: 'Teaching Approach',
      verified: school?.teaching_approach_verified,
      content: school?.teaching_approach,
    },
    {
      title: 'School History',
      verified: school?.history_verified,
      content: school?.history,
    },
    {
      title: 'Management Information',
      verified: school?.management_info_verified,
      content: school?.management_info,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <VerificationBadge kind="directory_reported" />
          <VerificationBadge kind="awaiting_verification" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900">
          About {school?.school_name ?? 'British Nursery & Primary School'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Only directory-reported identification and administrator-verified statements are
          displayed below. Unverified school fields remain clearly marked.
        </p>
      </div>

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Verified Directory Identity</h2>
          <VerificationBadge kind="directory_reported" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">School Name</p>
            <p className="font-medium text-slate-900">{school?.school_name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Category &amp; Directory Code</p>
            <p className="font-medium text-slate-900">
              {school?.school_category} (Code: {school?.directory_school_code})
            </p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs text-slate-500">Directory-Reported Address</p>
            <p className="font-medium text-slate-900">{school?.address}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Headmaster / Principal</p>
            <p className="text-slate-700">
              {school?.principal_verified && school.principal_name
                ? school.principal_name
                : 'Information to be confirmed by school administration.'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Recognition / Affiliation</p>
            <p className="text-slate-700">Information to be confirmed by school administration.</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {editableSections.map((sec) => (
          <Card key={sec.title} className="p-6 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">{sec.title}</h3>
              <VerificationBadge
                kind={sec.verified ? 'officially_verified' : 'awaiting_verification'}
              />
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {sec.verified && sec.content
                ? sec.content
                : 'Information to be confirmed by school administration.'}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
