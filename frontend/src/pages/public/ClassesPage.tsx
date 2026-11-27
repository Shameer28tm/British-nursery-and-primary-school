import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { Button, Card, LoadingState, VerificationBadge } from '../../components/ui/primitives';
import { useSchoolProfile } from '../../hooks/useSchoolProfile';

export function ClassesPage() {
  const { data, isLoading } = useSchoolProfile();
  if (isLoading) return <LoadingState label="Loading class configuration..." />;

  const classes = data?.school.classes_config ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <VerificationBadge kind="directory_reported" />
            <VerificationBadge kind="demo_only" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">Classes &amp; Grade Levels</h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            These initial class options reflect directory-listed Nursery &amp; Primary levels
            (LKG, UKG, Classes 1–5). Listing a grade here does not guarantee current seat
            availability; school administration confirms admissions per academic year.
          </p>
        </div>
        <Link to="/admissions">
          <Button>Enquire About a Grade</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {classes.map((cls) => (
          <Card key={cls.grade} className="p-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-navy-900">
                  <BookOpen className="h-4 w-4 text-brand-600" />
                  {cls.label}
                </span>
                <VerificationBadge
                  kind={cls.source === 'admin_verified' ? 'officially_verified' : 'demo_only'}
                />
              </div>
              <p className="mt-3 text-sm text-slate-600">
                {cls.description ?? 'Directory-listed Nursery & Primary grade.'}
              </p>
            </div>
            <div className="border-t border-slate-100 pt-3 text-xs space-y-1">
              <p className="text-slate-500">
                Age Guidance: <span className="text-slate-800 font-medium">{cls.age_range}</span>
              </p>
              <p className="text-slate-500">
                Admission Status:{' '}
                <span className="text-slate-800 font-medium">{cls.seats_status}</span>
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
