import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { apiRequest, IS_DEMO_MODE } from '../lib/api';
import { useToast } from '../hooks/useToast';
import { Button } from './ui/primitives';

const enquiryFormSchema = z.object({
  parent_name: z.string().trim().min(2, 'Please enter parent / guardian name.'),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => {
        const cleaned = val.replace(/[\s\-().]/g, '');
        return /^(\+?[1-9]\d{7,14}|0?[6-9]\d{9}|91[6-9]\d{9})$/.test(cleaned);
      },
      'Enter a valid 10-digit Indian mobile number or international format (+...).',
    ),
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  child_name: z.string().trim().optional().or(z.literal('')),
  child_age: z.string().optional(),
  interested_grade: z.enum([
    'LKG',
    'UKG',
    'Class 1',
    'Class 2',
    'Class 3',
    'Class 4',
    'Class 5',
    'Undecided',
  ]),
  preferred_language: z.enum(['en', 'ta', 'tanglish']),
  preferred_visit_date: z.string().optional().or(z.literal('')),
  parent_question: z.string().trim().max(1000).optional().or(z.literal('')),
  consent_call: z.boolean(),
  consent_whatsapp: z.boolean(),
});

type EnquiryFormValues = z.infer<typeof enquiryFormSchema>;

export function EnquiryForm({
  source = 'website_form',
  submitLabel = 'Submit Admission Enquiry',
}: {
  source?: 'website_form' | 'contact_form';
  submitLabel?: string;
}) {
  const { notify } = useToast();
  const [submittedResult, setSubmittedResult] = useState<{
    leadId: string;
    isDuplicate: boolean;
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquiryFormSchema),
    defaultValues: {
      interested_grade: 'LKG',
      preferred_language: 'en',
      consent_call: true,
      consent_whatsapp: false,
    },
  });

  async function onSubmit(values: EnquiryFormValues) {
    try {
      const normalizedInput = values.phone.replace(/[\s\-().]/g, '');
      const res = await apiRequest<{
        lead_id: string;
        is_duplicate: boolean;
        message: string;
      }>('/public/enquiries', {
        method: 'POST',
        body: {
          ...values,
          phone: normalizedInput,
          child_age: values.child_age ? Number(values.child_age) : null,
          enquiry_source: source,
        },
      });
      setSubmittedResult({
        leadId: res.lead_id,
        isDuplicate: res.is_duplicate,
        message: res.message,
      });
      notify({
        title: res.is_duplicate ? 'Existing enquiry updated' : 'Enquiry registered',
        description: res.message,
        variant: 'success',
      });
      reset();
    } catch (err) {
      notify({
        title: 'Submission failed',
        description: err instanceof Error ? err.message : 'Please check your input.',
        variant: 'error',
      });
    }
  }

  if (submittedResult) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-semibold text-emerald-950">
              {submittedResult.isDuplicate ? 'Enquiry Updated' : 'Enquiry Registered'}
            </h3>
            <p className="mt-1 text-sm text-emerald-900">{submittedResult.message}</p>
            <p className="mt-2 text-xs text-emerald-800">
              Reference ID: <span className="font-mono">{submittedResult.leadId}</span>
              {IS_DEMO_MODE ? ' (DEMO MODE — isolated demonstration record)' : ''}
            </p>
            <Button
              className="mt-4"
              variant="outline"
              size="sm"
              onClick={() => setSubmittedResult(null)}
            >
              Submit Another Enquiry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Parent / Guardian Name *
          </label>
          <input
            {...register('parent_name')}
            placeholder="e.g. Karthik Sundar"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          {errors.parent_name && (
            <p className="mt-1 text-xs text-rose-600">{errors.parent_name.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Mobile Number *
          </label>
          <input
            {...register('phone')}
            placeholder="10-digit Indian mobile (e.g. 9876543210)"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Interested Class (Demo List) *
          </label>
          <select
            {...register('interested_grade')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="LKG">LKG</option>
            <option value="UKG">UKG</option>
            <option value="Class 1">Class 1</option>
            <option value="Class 2">Class 2</option>
            <option value="Class 3">Class 3</option>
            <option value="Class 4">Class 4</option>
            <option value="Class 5">Class 5</option>
            <option value="Undecided">Undecided</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Child Age (Years, Optional)
          </label>
          <input
            type="number"
            min={2}
            max={14}
            {...register('child_age')}
            placeholder="e.g. 4"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Preferred Communication Language
          </label>
          <select
            {...register('preferred_language')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="en">English</option>
            <option value="ta">Tamil (தமிழ்)</option>
            <option value="tanglish">Tanglish</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Preferred Campus Visit Date (Optional)
          </label>
          <input
            type="date"
            {...register('preferred_visit_date')}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Your Question for School Administration
        </label>
        <textarea
          rows={3}
          {...register('parent_question')}
          placeholder="Ask about admission availability, school timings, or campus visit..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
        />
      </div>

      <div className="space-y-2 rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
        <label className="flex items-start gap-2">
          <input type="checkbox" {...register('consent_call')} className="mt-0.5 rounded" />
          <span>I consent to receive a follow-up phone call regarding this admission enquiry.</span>
        </label>
        <label className="flex items-start gap-2">
          <input type="checkbox" {...register('consent_whatsapp')} className="mt-0.5 rounded" />
          <span>
            Optional WhatsApp updates opt-in (disabled in demonstration mode; requires school Meta
            verification).
          </span>
        </label>
      </div>

      <Button type="submit" disabled={isSubmitting} size="lg" className="w-full sm:w-auto">
        {isSubmitting ? 'Submitting...' : submitLabel}
      </Button>
    </form>
  );
}
