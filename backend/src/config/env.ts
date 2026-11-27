import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export interface AppConfig {
  nodeEnv: string;
  port: number;
  demoMode: boolean;
  frontendUrl: string;
  demoJwtSecret: string;
  demoAdminEmail: string;
  demoAdminPassword: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
  openaiApiKey: string;
  openaiModel: string;
  openaiTemperature: number;
  openaiTimeoutMs: number;
  n8nWebhookBaseUrl: string;
  n8nWebhookAuthHeader: string;
  n8nWebhookSecret: string;
  whatsappVerified: boolean;
  whatsappPhoneNumberId: string;
  whatsappAccessToken: string;
  whatsappVerifyToken: string;
  googleCalendarEnabled: boolean;
  googleCalendarId: string;
  timezone: string;
}

export function loadConfig(): AppConfig {
  const demoModeEnv = process.env.DEMO_MODE ?? process.env.VITE_DEMO_MODE ?? 'true';
  const parsedTemp = Number(process.env.OPENAI_TEMPERATURE ?? '0.2');
  const parsedTimeout = Number(process.env.OPENAI_TIMEOUT_MS ?? '20000');

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: Number(process.env.PORT ?? '4000'),
    demoMode: demoModeEnv.toLowerCase() === 'true',
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
    demoJwtSecret:
      process.env.DEMO_JWT_SECRET ?? 'british-school-ai-local-demo-signing-secret-2026',
    demoAdminEmail: process.env.DEMO_ADMIN_EMAIL ?? 'admin@britishschool-demo.local',
    demoAdminPassword: process.env.DEMO_ADMIN_PASSWORD ?? 'DemoAdmin!2026',
    supabaseUrl: process.env.SUPABASE_URL ?? '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? '',
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
    openaiApiKey: process.env.OPENAI_API_KEY ?? '',
    openaiModel: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
    openaiTemperature: Number.isFinite(parsedTemp) ? Math.min(1, Math.max(0, parsedTemp)) : 0.2,
    openaiTimeoutMs: Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : 20000,
    n8nWebhookBaseUrl: process.env.N8N_WEBHOOK_BASE_URL ?? '',
    n8nWebhookAuthHeader: process.env.N8N_WEBHOOK_AUTH_HEADER ?? 'x-n8n-signature',
    n8nWebhookSecret: process.env.N8N_WEBHOOK_SECRET ?? '',
    whatsappVerified: (process.env.WHATSAPP_BUSINESS_CONFIG_VERIFIED ?? 'false').toLowerCase() === 'true',
    whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? '',
    whatsappAccessToken: process.env.WHATSAPP_ACCESS_TOKEN ?? '',
    whatsappVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN ?? '',
    googleCalendarEnabled: (process.env.GOOGLE_CALENDAR_ENABLED ?? 'false').toLowerCase() === 'true',
    googleCalendarId: process.env.GOOGLE_CALENDAR_ID ?? '',
    timezone: process.env.DEFAULT_SCHOOL_TIMEZONE ?? 'Asia/Kolkata',
  };
}
