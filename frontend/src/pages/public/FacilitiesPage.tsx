import { Card, VerificationBadge } from '../../components/ui/primitives';

const PLACEHOLDER_AREAS = [
  'Classrooms & Early Learning Spaces',
  'Play Area & Outdoor Activity Zone',
  'Library & Reading Corner',
  'Safety, Security & Campus Access',
  'Drinking Water & Sanitation',
  'School Transport Routes',
];

export function FacilitiesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-8">
      <div>
        <div className="mb-2">
          <VerificationBadge kind="awaiting_verification" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900">Campus Facilities</h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          To uphold strict factual accuracy, facility descriptions and campus photographs are left
          as placeholders until officially provided and approved by British Nursery &amp; Primary
          School administration.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PLACEHOLDER_AREAS.map((area) => (
          <Card key={area} className="p-6 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">{area}</h2>
              <VerificationBadge kind="awaiting_verification" />
            </div>
            <p className="text-sm text-slate-600">
              Information to be confirmed by school administration.
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
