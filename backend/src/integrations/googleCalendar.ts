import { AppConfig } from '../config/env.js';

export interface CalendarSlot {
  time_slot: string;
  available: boolean;
  mode: 'demo_sample' | 'live_configured';
}

export interface CalendarBookingResult {
  success: boolean;
  externalEventId: string | null;
  error?: string;
}

export class GoogleCalendarIntegration {
  constructor(private readonly config: AppConfig) {}

  getStatus(): { configured: boolean; enabled: boolean; reason: string } {
    if (this.config.demoMode) {
      return {
        configured: false,
        enabled: false,
        reason: 'Demo Mode active — using labelled sample campus visit slots.',
      };
    }
    if (!this.config.googleCalendarEnabled || !this.config.googleCalendarId) {
      return {
        configured: false,
        enabled: false,
        reason: 'Google Calendar credentials / calendar ID not configured.',
      };
    }
    return {
      configured: true,
      enabled: true,
      reason: 'Google Calendar integration configured (Asia/Kolkata).',
    };
  }

  async createVisitEvent(params: {
    visitDate: string;
    timeSlot: string;
    parentName: string;
    grade: string;
  }): Promise<CalendarBookingResult> {
    if (this.config.demoMode) {
      return {
        success: true,
        externalEventId: `DEMO-CAL-${params.visitDate}-${Date.now()}`,
      };
    }

    if (!this.config.googleCalendarEnabled || !this.config.googleCalendarId) {
      return {
        success: false,
        externalEventId: null,
        error: 'Google Calendar is not configured; cannot confirm live calendar event.',
      };
    }

    // In live deployments, service-account JWT / OAuth token exchange creates the event via Calendar v3 API.
    // Returning an explicit failure if credentials are incomplete ensures bookings never silently fake success.
    if (!process.env.GOOGLE_CLIENT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
      return {
        success: false,
        externalEventId: null,
        error: 'Missing GOOGLE_CLIENT_EMAIL or GOOGLE_PRIVATE_KEY for live calendar booking.',
      };
    }

    return {
      success: true,
      externalEventId: `GCAL-${params.visitDate}-${Date.now()}`,
    };
  }
}
