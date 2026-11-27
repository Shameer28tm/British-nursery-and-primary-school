import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

describe('British School AI Backend API Integration', () => {
  const { app, config } = createApp({ demoMode: true, openaiApiKey: '' });

  async function loginAsDemoAdmin(): Promise<string> {
    const res = await request(app).post('/api/auth/login').send({
      email: config.demoAdminEmail,
      password: config.demoAdminPassword,
    });
    expect(res.status).toBe(200);
    return res.body.token as string;
  }

  it('denies unauthenticated access to admin APIs', async () => {
    const res = await request(app).get('/api/admin/leads');
    expect(res.status).toBe(401);
  });

  it('serves verified public school identity without exposing parent data', async () => {
    const res = await request(app).get('/api/public/school-profile');
    expect(res.status).toBe(200);
    expect(res.body.school.school_name).toBe('British Nursery & Primary School');
    expect(res.body.school.directory_school_code).toBe('1018');
    expect(res.body.school.official_phone).toBeNull();
  });

  it('handles unknown AI questions safely without fabricating fees', async () => {
    const res = await request(app).post('/api/public/chat').send({
      message: 'What are the exact annual school fees for LKG?',
      language_hint: 'en',
    });
    expect(res.status).toBe(200);
    expect(res.body.ai_response.answered_from_verified_knowledge).toBe(false);
    expect(res.body.ai_response.reply).toContain("don't have confirmed information");
  });

  it('creates leads, prevents duplicates via normalized phone, and updates status', async () => {
    const token = await loginAsDemoAdmin();

    const first = await request(app).post('/api/public/enquiries').send({
      parent_name: 'DEMO Parent Integration',
      phone: '9876543219',
      interested_grade: 'LKG',
      preferred_language: 'en',
      enquiry_source: 'website_form',
    });
    expect(first.status).toBe(201);
    expect(first.body.is_duplicate).toBe(false);

    const dup = await request(app).post('/api/public/enquiries').send({
      parent_name: 'DEMO Parent Integration',
      phone: '+91 98765 43219',
      interested_grade: 'LKG',
      preferred_language: 'en',
      enquiry_source: 'ai_chat',
      parent_question: 'Following up on LKG',
    });
    expect(dup.status).toBe(200);
    expect(dup.body.is_duplicate).toBe(true);
    expect(dup.body.lead_id).toBe(first.body.lead_id);

    const patch = await request(app)
      .patch(`/api/admin/leads/${first.body.lead_id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'interested', priority: 'high' });
    expect(patch.status).toBe(200);
    expect(patch.body.lead.status).toBe('interested');
  });

  it('books campus visit in demo mode and prevents double-booking conflict', async () => {
    const date = new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10);
    const slot = '09:30 AM - 10:15 AM';

    const book1 = await request(app).post('/api/public/visits/book').send({
      parent_name: 'DEMO Visit Parent 1',
      phone: '9876509988',
      interested_grade: 'UKG',
      visit_date: date,
      time_slot: slot,
    });
    expect(book1.status).toBe(201);

    const book2 = await request(app).post('/api/public/visits/book').send({
      parent_name: 'DEMO Visit Parent 2',
      phone: '9876509977',
      interested_grade: 'LKG',
      visit_date: date,
      time_slot: slot,
    });
    expect(book2.status).toBe(409);
  });

  it('supports human handover, follow-up creation & completion, and demo reset', async () => {
    const token = await loginAsDemoAdmin();

    const handover = await request(app).post('/api/public/handover').send({
      parent_name: 'DEMO Handover Parent',
      phone: '9876501122',
      reason: 'Want to speak with admissions office.',
    });
    expect(handover.status).toBe(201);

    const followup = await request(app)
      .post('/api/admin/followups')
      .set('Authorization', `Bearer ${token}`)
      .send({
        lead_id: handover.body.lead_id,
        channel: 'phone',
        title: 'Call parent after handover',
        due_at: new Date(Date.now() + 3600_000).toISOString(),
      });
    expect(followup.status).toBe(201);

    const done = await request(app)
      .patch(`/api/admin/followups/${followup.body.followup.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completed' });
    expect(done.status).toBe(200);
    expect(done.body.followup.status).toBe('completed');

    const reset = await request(app)
      .post('/api/admin/demo/reset')
      .set('Authorization', `Bearer ${token}`);
    expect(reset.status).toBe(200);
  });

  it('returns clear configuration error when Supabase credentials are missing in live mode', () => {
    expect(() =>
      createApp({
        demoMode: false,
        supabaseUrl: '',
        supabaseServiceRoleKey: '',
      }),
    ).toThrow(/SUPABASE_URL/);
  });
});
