import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../hooks/useToast';
import { Button, Card, LoadingState, VerificationBadge } from '../../components/ui/primitives';
import { SchoolSettings } from '../../types/api';

export function SchoolProfilePage() {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-school-profile'],
    queryFn: () => apiRequest<{ settings: SchoolSettings }>('/admin/school-profile', { auth: true }),
  });

  const [phone, setPhone] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [email, setEmail] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [principal, setPrincipal] = useState('');
  const [principalVerified, setPrincipalVerified] = useState(false);
  const [timings, setTimings] = useState('');
  const [timingsVerified, setTimingsVerified] = useState(false);
  const [academicYear, setAcademicYear] = useState('');
  const [academicYearVerified, setAcademicYearVerified] = useState(false);
  const [vision, setVision] = useState('');
  const [visionVerified, setVisionVerified] = useState(false);
  const [mission, setMission] = useState('');
  const [missionVerified, setMissionVerified] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const s = data?.settings;
    if (s) {
      setPhone(s.official_phone ?? '');
      setPhoneVerified(s.official_phone_verified);
      setEmail(s.official_email ?? '');
      setEmailVerified(s.official_email_verified);
      setPrincipal(s.principal_name ?? '');
      setPrincipalVerified(s.principal_verified);
      setTimings(s.school_timings ?? '');
      setTimingsVerified(s.school_timings_verified);
      setAcademicYear(s.academic_year ?? '');
      setAcademicYearVerified(s.academic_year_verified);
      setVision(s.vision ?? '');
      setVisionVerified(s.vision_verified);
      setMission(s.mission ?? '');
      setMissionVerified(s.mission_verified);
    }
  }, [data?.settings]);

  if (isLoading || !data) return <LoadingState label="Loading school profile..." />;
  const s = data.settings;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/admin/school-profile', {
        method: 'PATCH',
        body: {
          official_phone: phone || null,
          official_phone_verified: phoneVerified,
          official_email: email || null,
          official_email_verified: emailVerified,
          principal_name: principal || null,
          principal_verified: principalVerified,
          school_timings: timings || null,
          school_timings_verified: timingsVerified,
          academic_year: academicYear || null,
          academic_year_verified: academicYearVerified,
          vision: vision || null,
          vision_verified: visionVerified,
          mission: mission || null,
          mission_verified: missionVerified,
        },
        auth: true,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-school-profile'] });
      await queryClient.invalidateQueries({ queryKey: ['public-school-profile'] });
      notify({ title: 'School profile updated', variant: 'success' });
    } catch (err) {
      notify({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Check input values.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">School Profile Configuration</h1>
        <p className="text-sm text-slate-600">
          Directory-reported baseline is locked as reference; enter and verify official school
          information below once authorized by school management.
        </p>
      </div>

      <Card className="p-5 bg-slate-50 space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-900">{s.school_name}</span>
          <VerificationBadge kind="directory_reported" />
        </div>
        <p className="text-slate-600">{s.address}</p>
        <p className="text-xs text-slate-500">
          Category: {s.school_category} · Directory Code: {s.directory_school_code}
        </p>
      </Card>

      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-5 text-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Official Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="To be confirmed"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={phoneVerified}
                  onChange={(e) => setPhoneVerified(e.target.checked)}
                />
                Mark as officially verified for public site
              </label>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Official Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="To be confirmed"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={emailVerified}
                  onChange={(e) => setEmailVerified(e.target.checked)}
                />
                Mark as officially verified for public site
              </label>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Headmaster / Principal Name
              </label>
              <input
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                placeholder="To be confirmed"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={principalVerified}
                  onChange={(e) => setPrincipalVerified(e.target.checked)}
                />
                Mark as officially verified
              </label>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Academic Year</label>
              <input
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="To be confirmed"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={academicYearVerified}
                  onChange={(e) => setAcademicYearVerified(e.target.checked)}
                />
                Mark as officially verified
              </label>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">School Timings</label>
            <input
              value={timings}
              onChange={(e) => setTimings(e.target.value)}
              placeholder="Information to be confirmed by school administration."
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
            <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={timingsVerified}
                onChange={(e) => setTimingsVerified(e.target.checked)}
              />
              Mark as officially verified (enables AI to share timings)
            </label>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">School Vision</label>
            <textarea
              rows={2}
              value={vision}
              onChange={(e) => setVision(e.target.value)}
              placeholder="Information to be confirmed by school administration."
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
            <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={visionVerified}
                onChange={(e) => setVisionVerified(e.target.checked)}
              />
              Mark as officially verified
            </label>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">School Mission</label>
            <textarea
              rows={2}
              value={mission}
              onChange={(e) => setMission(e.target.value)}
              placeholder="Information to be confirmed by school administration."
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
            <label className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={missionVerified}
                onChange={(e) => setMissionVerified(e.target.checked)}
              />
              Mark as officially verified
            </label>
          </div>

          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save School Profile'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
