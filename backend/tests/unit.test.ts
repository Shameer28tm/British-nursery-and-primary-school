import { describe, expect, it } from 'vitest';
import {
  detectLanguage,
  validateAiOutputStrict,
} from '../src/integrations/openai.js';
import { WhatsAppIntegration } from '../src/integrations/whatsapp.js';
import { loadConfig } from '../src/config/env.js';
import { normalizeAndValidatePhone } from '../src/services/phone.js';
import { DemoDataStore } from '../src/services/store.js';

describe('Phone normalization & validation', () => {
  it('normalizes 10-digit Indian mobile numbers to +91 format', () => {
    expect(normalizeAndValidatePhone('9876543210')).toEqual({
      valid: true,
      normalized: '+919876543210',
    });
    expect(normalizeAndValidatePhone('+91 98765 43210')).toEqual({
      valid: true,
      normalized: '+919876543210',
    });
    expect(normalizeAndValidatePhone('09876543210')).toEqual({
      valid: true,
      normalized: '+919876543210',
    });
  });

  it('supports international E.164 numbers and rejects invalid Indian numbers', () => {
    expect(normalizeAndValidatePhone('+447911123456').valid).toBe(true);
    expect(normalizeAndValidatePhone('12345').valid).toBe(false);
    expect(normalizeAndValidatePhone('5123456789').valid).toBe(false);
  });
});

describe('AI language detection & strict output Zod validation', () => {
  it('detects English, Tamil script, and Tanglish', () => {
    expect(detectLanguage('Is LKG admission open?')).toBe('en');
    expect(detectLanguage('LKG சேர்க்கை எப்போது?')).toBe('ta');
    expect(detectLanguage('Class 2 fees evlo sollunga')).toBe('tanglish');
  });

  it('rejects malformed or incomplete AI JSON output safely', () => {
    expect(() =>
      validateAiOutputStrict({
        reply: '',
        detected_language: 'fr',
      }),
    ).toThrow();
  });
});

describe('Knowledge verification & follow-up pause rules', () => {
  it('returns only verified knowledge records in searchVerifiedKnowledge', async () => {
    const store = new DemoDataStore('admin@britishschool-demo.local');
    const results = await store.searchVerifiedKnowledge('fee');
    expect(results.every((r) => r.verification_status === 'verified')).toBe(true);
    expect(results.some((r) => r.category === 'fees')).toBe(false);
  });

  it('auto-pauses scheduled follow-ups when lead opts out or becomes not_interested', async () => {
    const store = new DemoDataStore('admin@britishschool-demo.local');
    const [admin] = await store.listProfiles();
    const { lead } = await store.upsertLead({
      parent_name: 'DEMO Unit Parent',
      phone: '9876501234',
      interested_grade: 'LKG',
      preferred_language: 'en',
      enquiry_source: 'website_form',
    });
    const before = await store.listFollowups({ lead_id: lead.id, status: 'scheduled' });
    expect(before.length).toBeGreaterThan(0);

    await store.updateLead(lead.id, { status: 'not_interested' }, admin);
    const after = await store.listFollowups({ lead_id: lead.id, status: 'scheduled' });
    expect(after.length).toBe(0);
  });

  it('blocks external WhatsApp sending in demo mode or when unverified', async () => {
    const config = { ...loadConfig(), demoMode: true };
    const wa = new WhatsAppIntegration(config);
    const result = await wa.sendMessage({
      toPhone: '+919876543210',
      body: 'Hello',
      optedIn: true,
      suppressed: false,
      within24hWindow: true,
    });
    expect(result.sent).toBe(false);
    expect(result.status).toBe('simulated_demo');
  });
});
