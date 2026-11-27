import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { LeadPriority, LeadStatus } from '../types/api';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatIST(isoTimestamp: string | null | undefined): string {
  if (!isoTimestamp) return '—';
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(d);
}

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new_lead: 'New Lead',
  contacted: 'Contacted',
  interested: 'Interested',
  visit_scheduled: 'Visit Scheduled',
  application_started: 'Application Started',
  admitted: 'Admitted',
  not_interested: 'Not Interested',
};

export function getStatusBadgeTone(status: LeadStatus): string {
  switch (status) {
    case 'new_lead':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'contacted':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'interested':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'visit_scheduled':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'application_started':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'admitted':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'not_interested':
      return 'bg-rose-50 text-rose-700 border-rose-200';
  }
}

export function getPriorityBadgeTone(priority: LeadPriority): string {
  switch (priority) {
    case 'urgent':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'high':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'normal':
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}
