import OpenAI from 'openai';
import { AppConfig } from '../config/env.js';
import { DataStore } from '../services/store.js';
import {
  AiMetrics,
  GradeOption,
  KnowledgeCategory,
  LanguageCode,
} from '../types/domain.js';
import { AIResponseSchema } from '../validators/schemas.js';
import { GoogleCalendarIntegration } from './googleCalendar.js';
import { z } from 'zod';

export type ValidatedAIResponse = z.infer<typeof AIResponseSchema>;

export interface AiReceptionistContext {
  conversationId: string;
  history: Array<{ role: 'parent' | 'ai' | 'staff'; content: string }>;
  userMessage: string;
  languageHint?: LanguageCode;
  parentContext?: {
    parent_name?: string;
    phone?: string;
    interested_grade?: GradeOption;
    child_age?: number;
  };
}

export function detectLanguage(text: string, hint?: LanguageCode): LanguageCode {
  if (/[\u0B80-\u0BFF]/.test(text)) {
    return 'ta';
  }
  const tanglishMarkers =
    /\b(venum|irukka|irukaa|eppo|enna|sollunga|pannalam|panna|pesanum|kitta|evlo|fees evlo|vanakkam|nandri|illa|aama|konjam)\b/i;
  if (tanglishMarkers.test(text)) {
    return 'tanglish';
  }
  return hint ?? 'en';
}

export function validateAiOutputStrict(rawPayload: unknown): ValidatedAIResponse {
  return AIResponseSchema.parse(rawPayload);
}

const UNKNOWN_FALLBACK_BY_LANG: Record<LanguageCode, string> = {
  en: "I don't have confirmed information about that yet. I can help register your enquiry so the school team can follow up.",
  ta: 'அந்தத் தகவலை பள்ளி நிர்வாகம் இன்னும் உறுதிப்படுத்தவில்லை. உங்கள் விசாரணையைப் பதிவு செய்ய உதவட்டுமா? பள்ளி அலுவலகக் குழு உங்களைத் தொடர்பு கொண்டு தெளிவான விவரங்களைப் பகிர்வார்கள்.',
  tanglish:
    'Antha details-a school administration innum confirm pannala. Ungal enquiry-a register panna help pannava? School office team ungalukku call panni correct details share pannuvanga.',
};

export class AiReceptionistService {
  private metrics: AiMetrics;

  constructor(
    private readonly config: AppConfig,
    private readonly store: DataStore,
    private readonly calendar: GoogleCalendarIntegration,
  ) {
    this.metrics = {
      total_requests: 0,
      total_tokens_used: 0,
      failed_requests: 0,
      last_error: null,
      mode: config.openaiApiKey && !config.demoMode ? 'openai_live' : 'demo_simulation',
    };
  }

  getStatus(): { configured: boolean; enabled: boolean; reason: string; metrics: AiMetrics } {
    const hasKey = Boolean(this.config.openaiApiKey);
    if (!hasKey) {
      return {
        configured: false,
        enabled: false,
        reason: 'OPENAI_API_KEY not configured — running deterministic Demo AI Engine.',
        metrics: { ...this.metrics },
      };
    }
    return {
      configured: true,
      enabled: true,
      reason: `OpenAI (${this.config.openaiModel}) configured server-side.`,
      metrics: { ...this.metrics },
    };
  }

  getMetrics(): AiMetrics {
    return { ...this.metrics };
  }

  /**
   * Executes validated backend tools — the AI never writes directly to DB tables.
   */
  async executeTool(
    toolName: string,
    args: Record<string, unknown>,
  ): Promise<{ ok: boolean; data: unknown; knowledgeIds?: string[] }> {
    switch (toolName) {
      case 'searchSchoolInformation': {
        const query = typeof args.query === 'string' ? args.query : '';
        const category = typeof args.category === 'string' ? (args.category as KnowledgeCategory) : undefined;
        const records = await this.store.searchVerifiedKnowledge(query, category);
        return {
          ok: true,
          knowledgeIds: records.map((r) => r.id),
          data: records.map((r) => ({
            id: r.id,
            title: r.title,
            category: r.category,
            content: r.content,
            source_type: r.source_type,
          })),
        };
      }
      case 'getAdmissionInformation': {
        const settings = await this.store.getSchoolSettings();
        const records = await this.store.searchVerifiedKnowledge('admission', 'admissions');
        return {
          ok: true,
          knowledgeIds: records.map((r) => r.id),
          data: {
            school_name: settings.school_name,
            admissions_open: settings.admissions_open_verified
              ? settings.admissions_open
              : 'Information to be confirmed by school administration.',
            academic_year: settings.academic_year_verified
              ? settings.academic_year
              : 'Information to be confirmed by school administration.',
            classes_listed: settings.classes_config.map((c) => c.grade),
            verified_notes: records.map((r) => r.content),
          },
        };
      }
      case 'getFeeInformation': {
        const feeRecords = await this.store.searchVerifiedKnowledge('fee', 'fees');
        return {
          ok: true,
          knowledgeIds: feeRecords.map((r) => r.id),
          data:
            feeRecords.length > 0
              ? feeRecords.map((r) => ({ id: r.id, content: r.content }))
              : {
                  verified: false,
                  message: 'Information to be confirmed by school administration.',
                },
        };
      }
      case 'createLead': {
        const parentName = String(args.parent_name ?? '').trim();
        const phone = String(args.phone ?? '').trim();
        const grade = (String(args.interested_grade ?? 'Undecided') as GradeOption) || 'Undecided';
        if (!parentName || !phone) {
          return { ok: false, data: { error: 'Parent name and phone are required.' } };
        }
        const res = await this.store.upsertLead({
          parent_name: parentName,
          phone,
          interested_grade: grade,
          child_age: typeof args.child_age === 'number' ? args.child_age : null,
          preferred_language: (args.preferred_language as LanguageCode) ?? 'en',
          enquiry_source: 'ai_chat',
          parent_question: typeof args.parent_question === 'string' ? args.parent_question : null,
        });
        return { ok: true, data: { lead_id: res.lead.id, is_duplicate: res.isDuplicate } };
      }
      case 'updateLead': {
        const phone = typeof args.phone === 'string' ? args.phone : '';
        if (!phone) return { ok: false, data: { error: 'Phone required to locate lead.' } };
        const res = await this.store.upsertLead({
          parent_name: String(args.parent_name ?? 'Parent'),
          phone,
          interested_grade: (args.interested_grade as GradeOption) ?? 'Undecided',
          preferred_language: (args.preferred_language as LanguageCode) ?? 'en',
          enquiry_source: 'ai_chat',
          parent_question: typeof args.parent_question === 'string' ? args.parent_question : null,
        });
        return { ok: true, data: { lead_id: res.lead.id, merged: res.isDuplicate } };
      }
      case 'checkCampusVisitAvailability': {
        const date =
          typeof args.visit_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.visit_date)
            ? args.visit_date
            : new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
        const slots = await this.store.getAvailableSlots(date);
        return { ok: true, data: { date, timezone: 'Asia/Kolkata', slots } };
      }
      case 'bookCampusVisit': {
        const parentName = String(args.parent_name ?? '').trim();
        const phone = String(args.phone ?? '').trim();
        const visitDate = String(args.visit_date ?? '').trim();
        const timeSlot = String(args.time_slot ?? '').trim();
        const grade = String(args.interested_grade ?? 'Undecided');
        if (!parentName || !phone || !visitDate || !timeSlot) {
          return { ok: false, data: { error: 'Missing required visit booking fields.' } };
        }
        const calRes = await this.calendar.createVisitEvent({
          visitDate,
          timeSlot,
          parentName,
          grade,
        });
        if (!calRes.success) {
          return { ok: false, data: { error: calRes.error ?? 'Calendar booking failed.' } };
        }
        const visit = await this.store.bookVisit({
          parent_name: parentName,
          phone,
          interested_grade: grade,
          visit_date: visitDate,
          time_slot: timeSlot,
          external_calendar_event_id: calRes.externalEventId,
        });
        return { ok: true, data: { visit_id: visit.id, status: visit.status } };
      }
      case 'requestHumanHandover': {
        const convId = typeof args.conversation_id === 'string' ? args.conversation_id : '';
        if (convId) {
          await this.store.updateConversation(convId, {
            ownership: 'human',
            status: 'handover_requested',
          });
        }
        return {
          ok: true,
          data: { handover_requested: true, conversation_id: convId },
        };
      }
      default:
        return { ok: false, data: { error: `Unknown tool: ${toolName}` } };
    }
  }

  async generateReply(ctx: AiReceptionistContext): Promise<{
    response: ValidatedAIResponse;
    mode: 'demo_simulation' | 'openai_live';
    tokensUsed: number;
  }> {
    this.metrics.total_requests += 1;
    const lang = detectLanguage(ctx.userMessage, ctx.languageHint);

    // Use live OpenAI when API key is configured
    if (this.config.openaiApiKey) {
      try {
        return await this.runOpenAiPipeline(ctx, lang);
      } catch (err) {
        this.metrics.failed_requests += 1;
        this.metrics.last_error = err instanceof Error ? err.message : 'OpenAI call failed';
        // Fall back safely without leaking internal errors or fabricating facts
        const safeFallback = validateAiOutputStrict({
          reply: UNKNOWN_FALLBACK_BY_LANG[lang],
          detected_language: lang,
          intent: 'unknown_info',
          answered_from_verified_knowledge: false,
          knowledge_record_ids: [],
          suggested_follow_up_questions: ['Would you like to leave your name and phone number for a callback?'],
          handover_recommended: true,
        });
        return {
          response: safeFallback,
          mode: 'demo_simulation',
          tokensUsed: 0,
        };
      }
    }

    const demoResponse = await this.runDeterministicDemoEngine(ctx, lang);
    return {
      response: validateAiOutputStrict(demoResponse),
      mode: 'demo_simulation',
      tokensUsed: 0,
    };
  }

  private async runOpenAiPipeline(ctx: AiReceptionistContext, lang: LanguageCode) {
    const settings = await this.store.getSchoolSettings();
    const verifiedKnowledge = await this.store.listKnowledge(false);

    const client = new OpenAI({
      apiKey: this.config.openaiApiKey,
      timeout: this.config.openaiTimeoutMs,
    });

    const systemPrompt = [
      `You are a warm, polite, parent-friendly admissions helper for ${settings.school_name} (${settings.address}).`,
      'PERSONALITY: Speak naturally like a caring primary school front-office coordinator. Be concise, patient, and welcoming — never robotic or salesy.',
      'STRICT RULES:',
      '1. ONLY use verified facts from tool outputs or the verified knowledge list below.',
      '2. NEVER invent fees, timings, seat availability, principal name, official phone, email, facilities, or transport.',
      `3. When information is unverified or missing, reply gently with: "${UNKNOWN_FALLBACK_BY_LANG[lang]}"`,
      `4. Respond in the parent's language (${lang === 'ta' ? 'Tamil' : lang === 'tanglish' ? 'Tanglish (Tamil+English)' : 'English'}).`,
      '5. Ask at most 1-2 natural follow-up questions. Never make admission decisions.',
      '6. Return ONLY valid JSON matching the exact schema: { reply, detected_language, intent, answered_from_verified_knowledge, knowledge_record_ids, suggested_follow_up_questions, handover_recommended }.',
      `VERIFIED KNOWLEDGE RECORDS: ${JSON.stringify(
        verifiedKnowledge.map((k) => ({ id: k.id, title: k.title, category: k.category, content: k.content })),
      )}`,
    ].join('\n');

    const completion = await client.chat.completions.create({
      model: settings.ai_model || this.config.openaiModel,
      temperature: settings.ai_temperature ?? this.config.openaiTemperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        ...ctx.history.slice(-8).map((m) => ({
          role: (m.role === 'parent' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.content,
        })),
        { role: 'user', content: ctx.userMessage },
      ],
    });

    const tokens = completion.usage?.total_tokens ?? 0;
    this.metrics.total_tokens_used += tokens;

    const rawText = completion.choices[0]?.message?.content ?? '{}';
    const parsed = JSON.parse(rawText) as unknown;
    const validated = validateAiOutputStrict(parsed);
    return {
      response: validated,
      mode: 'openai_live' as const,
      tokensUsed: tokens,
    };
  }

  private async runDeterministicDemoEngine(
    ctx: AiReceptionistContext,
    lang: LanguageCode,
  ): Promise<ValidatedAIResponse> {
    const q = ctx.userMessage.toLowerCase();
    const settings = await this.store.getSchoolSettings();
    const verifiedRecords = await this.store.listKnowledge(false);

    const findIds = (categories: KnowledgeCategory[]) =>
      verifiedRecords.filter((r) => categories.includes(r.category)).map((r) => r.id);

    // Extract phone or grade if shared inline by parent
    const phoneMatch = ctx.userMessage.match(/(\+?\d[\d\s-]{8,15}\d)/);
    const gradeMatch = ctx.userMessage.match(/\b(lkg|ukg|class\s*[1-5])\b/i);
    const extractedGrade = gradeMatch
      ? (gradeMatch[1].replace(/\s+/g, ' ').replace(/^lkg$/i, 'LKG').replace(/^ukg$/i, 'UKG').replace(/^class\s*(\d)$/i, 'Class $1') as GradeOption)
      : undefined;

    if (phoneMatch && ctx.parentContext?.parent_name) {
      await this.executeTool('createLead', {
        parent_name: ctx.parentContext.parent_name,
        phone: phoneMatch[1],
        interested_grade: extractedGrade ?? ctx.parentContext.interested_grade ?? 'Undecided',
        preferred_language: lang,
        parent_question: ctx.userMessage,
      });
    }

    // 1. Human escalation / speak with staff
    if (/\b(staff|human|person|principal|call me|counsellor|speak|talk|pesanum|pesanuma)\b/i.test(q)) {
      await this.executeTool('requestHumanHandover', { conversation_id: ctx.conversationId });
      const replies: Record<LanguageCode, string> = {
        en: 'Of course — I would be glad to connect you with a school staff member. Could you please share your name and mobile number so our office team can reach out to you?',
        ta: 'நிச்சயமாக — உங்கள் உரையாடலை பள்ளி அலுவலகப் பணியாளருக்கு அனுப்பியுள்ளேன். தயவுசெய்து உங்கள் பெயர் மற்றும் கைபேசி எண்ணைப் பகிர்ந்தால், எங்கள் குழு உங்களைத் தொடர்பு கொள்ளும்.',
        tanglish:
          'Kandippa — ungal conversation-a school office staff-kitta forward pannitten. Office team ungalukku call panna ungal peru matrum mobile number share panna mudiyuma?',
      };
      return {
        reply: replies[lang],
        detected_language: lang,
        intent: 'human_handover',
        answered_from_verified_knowledge: false,
        knowledge_record_ids: [],
        suggested_follow_up_questions: ['Share parent name and mobile number'],
        handover_recommended: true,
        lead_score_signal: 80,
      };
    }

    // 2. Fees, timings, documents, transport, facilities (unverified unless admin added verified entry)
    if (/\b(fee|fees|tuition|amount|cost|evlo|katttanam|kattanam|timing|hours|time|open|document|certificate|birth|tc|bus|transport|van)\b/i.test(q)) {
      const hasTimingsVerified = settings.school_timings_verified && Boolean(settings.school_timings);
      if (/\b(timing|hours|time|open)\b/i.test(q) && hasTimingsVerified) {
        return {
          reply: `Our verified school timings are ${settings.school_timings}. Would you also like to arrange a campus visit?`,
          detected_language: lang,
          intent: 'timings',
          answered_from_verified_knowledge: true,
          knowledge_record_ids: findIds(['timings']),
          suggested_follow_up_questions: ['Book a campus visit'],
          handover_recommended: false,
          lead_score_signal: 70,
        };
      }

      const intent = /\b(fee|fees|tuition|amount|cost|evlo)\b/i.test(q)
        ? 'fees'
        : /\b(document|certificate|birth|tc)\b/i.test(q)
          ? 'documents'
          : /\b(timing|hours|time|open)\b/i.test(q)
            ? 'timings'
            : 'unknown_info';

      return {
        reply: `${UNKNOWN_FALLBACK_BY_LANG[lang]} ${
          lang === 'en'
            ? 'Which class are you looking for, and what is the best phone number to reach you?'
            : lang === 'ta'
              ? 'எந்த வகுப்பிற்கு விசாரிக்கிறீர்கள்? உங்கள் தொலைபேசி எண்ணைப் பகிர முடியுமா?'
              : 'Entha class-kaga kekkuringa, and ungal contact number enna?'
        }`,
        detected_language: lang,
        intent,
        answered_from_verified_knowledge: false,
        knowledge_record_ids: [],
        suggested_follow_up_questions: ['Register enquiry for staff confirmation'],
        handover_recommended: true,
        lead_score_signal: 72,
      };
    }

    // 3. Campus visit
    if (/\b(visit|tour|campus|see the school|appointment|slot|paakka|parkka)\b/i.test(q)) {
      const visitIds = findIds(['admissions']);
      const replies: Record<LanguageCode, string> = {
        en: 'You are most welcome to visit our campus at 53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil. You can pick a sample visit slot between 09:30 AM and 03:15 PM IST on our Campus Visit page, and our school office will confirm it. Which date works best for you?',
        ta: '53/25 சாந்தி தெரு, எடலகுடி, கோட்டார், நாகர்கோவில் உள்ள எங்கள் பள்ளி வளாகத்தைப் பார்வையிட உங்களை அன்புடன் வரவேற்கிறோம். காலை 09:30 முதல் மதியம் 03:15 IST வரை உள்ள மாதிரி நேரங்களில் ஒன்றைத் தேர்வு செய்யலாம். எந்தத் தேதி உங்களுக்கு வசதியாக இருக்கும்?',
        tanglish:
          '53/25 Chanthi Street, Edalakudy, Kottar, Nagercoil campus-a neenga vanthu paarkkalam. 09:30 AM - 03:15 PM IST kulla sample visit slots irukku — school office confirm pannuvanga. Entha date ungalukku convenient-a irukkum?',
      };
      return {
        reply: replies[lang],
        detected_language: lang,
        intent: 'visit_booking',
        answered_from_verified_knowledge: visitIds.length > 0,
        knowledge_record_ids: visitIds,
        suggested_follow_up_questions: ['Open Book a Campus Visit page'],
        handover_recommended: false,
        lead_score_signal: 85,
        extracted_lead_fields: extractedGrade ? { interested_grade: extractedGrade } : undefined,
      };
    }

    // 4. Classes / LKG / UKG / Admissions
    if (/\b(lkg|ukg|class|classes|grade|admission|admissions|seat|join|medium|english|சேர்க்கை|வகுப்பு)\b/i.test(q)) {
      const classIds = findIds(['classes', 'admissions']);
      const classList = settings.classes_config.map((c) => c.grade).join(', ');
      const availabilityNote = settings.admissions_open_verified
        ? settings.admissions_open
          ? 'Admissions are currently open.'
          : 'Admissions are currently closed.'
        : 'Current seat availability is confirmed directly by the school office.';

      const replies: Record<LanguageCode, string> = {
        en: `Hello! I would be happy to help with your ${extractedGrade ?? 'admission'} enquiry. Directory records list English-medium Pre-Primary and Primary classes (${classList}). ${availabilityNote} May I know your child's age and whether you'd like to arrange a campus visit?`,
        ta: `வணக்கம்! ${extractedGrade ?? 'சேர்க்கை'} குறித்த உங்கள் கேள்விக்கு உதவ மகிழ்ச்சி. பள்ளிப் பதிவுகளின்படி ஆங்கில வழியில் ${classList} வகுப்புகள் பட்டியலிடப்பட்டுள்ளன. தற்போதைய இட நிலவரத்தை பள்ளி அலுவலகம் உறுதிப்படுத்தும். உங்கள் குழந்தையின் வயதைப் பகிர்ந்து, பள்ளி வருகையைப் பதிவு செய்ய விரும்புகிறீர்களா?`,
        tanglish: `Hello! ${extractedGrade ?? 'Admission'} enquiry-la help panrathula santhosham. Directory records-padi English-medium-la ${classList} classes irukku. Current seat availability-a school office confirm pannuvanga. Ungal child age enna, oru campus visit arrange pannalama?`,
      };
      return {
        reply: replies[lang],
        detected_language: lang,
        intent: /\b(lkg|ukg|class\s*[1-5])\b/i.test(q) ? 'classes' : 'admissions',
        answered_from_verified_knowledge: classIds.length > 0,
        knowledge_record_ids: classIds,
        suggested_follow_up_questions: ['Submit admission enquiry', 'Book a campus visit'],
        handover_recommended: false,
        lead_score_signal: 75,
        extracted_lead_fields: extractedGrade ? { interested_grade: extractedGrade } : undefined,
      };
    }

    // 5. Location / Address / History / Greeting
    if (/\b(where|address|location|kottar|nagercoil|edalakudy|1990|established|udise|hello|hi|vanakkam|வணக்கம்)\b/i.test(q)) {
      const profileIds = findIds(['school_profile']);
      const replies: Record<LanguageCode, string> = {
        en: `Hello! Welcome to British Nursery & Primary School (${settings.address}). According to directory records (UDISE 33300202904), the school was established in 1990 as an English-medium, co-educational Nursery & Primary school. How can I help you with your child's enquiry today?`,
        ta: `வணக்கம்! பிரிட்டிஷ் நர்சரி & பிரைமரி பள்ளிக்கு (${settings.address}) அன்புடன் வரவேற்கிறோம். பள்ளிப் பதிவேட்டின்படி (UDISE 33300202904) 1990-இல் நிறுவப்பட்ட ஆங்கில வழி இருபாலர் ஆரம்பப் பள்ளியாகப் பட்டியலிடப்பட்டுள்ளது. இன்று உங்கள் குழந்தையின் சேர்க்கை குறித்து என்ன உதவி தேவை?`,
        tanglish: `Vanakkam! British Nursery & Primary School (${settings.address})-kku varaverkirom. Directory records-padi (UDISE 33300202904) ithu 1990-la start aanathu, English-medium co-ed school. Innaikku ungal child admission pathi enna help venum?`,
      };
      return {
        reply: replies[lang],
        detected_language: lang,
        intent: 'school_info',
        answered_from_verified_knowledge: profileIds.length > 0,
        knowledge_record_ids: profileIds,
        suggested_follow_up_questions: ['Ask about LKG / UKG classes', 'Book a campus visit'],
        handover_recommended: false,
        lead_score_signal: 50,
      };
    }

    // 6. Default unknown safety rule
    return {
      reply: UNKNOWN_FALLBACK_BY_LANG[lang],
      detected_language: lang,
      intent: 'unknown_info',
      answered_from_verified_knowledge: false,
      knowledge_record_ids: [],
      suggested_follow_up_questions: ['Register enquiry for staff', 'Request human callback'],
      handover_recommended: true,
      lead_score_signal: 55,
    };
  }
}
