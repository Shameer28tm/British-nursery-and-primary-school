import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SchoolImage } from '../../components/SchoolImage';
import { Button, LoadingState, VerificationBadge } from '../../components/ui/primitives';
import { useSchoolProfile } from '../../hooks/useSchoolProfile';

export function ClassesPage() {
  const { data, isLoading } = useSchoolProfile();
  if (isLoading) return <LoadingState label="Loading class structure..." />;

  const classes = data?.school.classes_config ?? [];
  const prePrimary = classes.filter((c) => c.grade === 'LKG' || c.grade === 'UKG');
  const primary = classes.filter((c) => c.grade.startsWith('Class'));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-cream-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge kind="directory_reported" />
            <VerificationBadge kind="demo_only" />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-navy-900">
            Classes &amp; Learning Stages
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Public directory records list an attached Pre-Primary section (LKG, UKG) and Primary
            classes from Class 1 to Class 5 in English medium. Current seat availability for any
            grade is confirmed by school administration.
          </p>
        </div>
        <Link to="/admissions">
          <Button>
            Enquire About a Class <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {/* Stage 1: Pre-Primary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5">
          <SchoolImage
            src="/images/creative-art.jpg"
            alt="Colouring pencils for early childhood creative activities"
            aspectClassName="aspect-[4/3]"
            className="rounded-xl border border-cream-200 shadow-sm"
          />
        </div>
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            Early Childhood Stage
          </p>
          <h2 className="font-serif text-2xl font-semibold text-navy-900">
            Pre-Primary (LKG &amp; UKG)
          </h2>
          <div className="divide-y divide-cream-200 rounded-xl border border-cream-200 bg-white px-5">
            {prePrimary.map((cls) => (
              <div key={cls.grade} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-900">{cls.label}</p>
                  <p className="text-xs text-slate-600">{cls.description}</p>
                </div>
                <div className="text-left sm:text-right text-xs">
                  <p className="text-slate-500">Age: {cls.age_range}</p>
                  <p className="font-medium text-amber-800">Admissions: {cls.seats_status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stage 2: Primary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 order-2 lg:order-1 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-sage-700">
            Primary Section (Directory Code UDISE 33300202904)
          </p>
          <h2 className="font-serif text-2xl font-semibold text-navy-900">
            Classes 1 to 5 (English Medium)
          </h2>
          <div className="divide-y divide-cream-200 rounded-xl border border-cream-200 bg-white px-5">
            {primary.map((cls) => (
              <div key={cls.grade} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-900">{cls.label}</p>
                  <p className="text-xs text-slate-600">{cls.description}</p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-500">Status: {cls.seats_status}</span>
                  <VerificationBadge
                    kind={cls.source === 'admin_verified' ? 'officially_verified' : 'demo_only'}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 order-1 lg:order-2">
          <SchoolImage
            src="/images/reading-library.jpg"
            alt="Wooden blocks spelling READ symbolizing primary literacy"
            aspectClassName="aspect-[4/3]"
            className="rounded-xl border border-cream-200 shadow-sm"
          />
        </div>
      </section>
    </div>
  );
}
