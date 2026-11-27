import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { AppConfig, loadConfig } from './config/env.js';
import { GoogleCalendarIntegration } from './integrations/googleCalendar.js';
import { N8nIntegration } from './integrations/n8n.js';
import { AiReceptionistService } from './integrations/openai.js';
import { WhatsAppIntegration } from './integrations/whatsapp.js';
import { errorHandler } from './middleware/security.js';
import { createAdminRouter } from './routes/admin.js';
import { createAuthRouter } from './routes/auth.js';
import { createPublicRouter } from './routes/public.js';
import { createWebhooksRouter } from './routes/webhooks.js';
import { createDataStore, DataStore } from './services/store.js';

export interface AppContext {
  app: express.Express;
  config: AppConfig;
  store: DataStore;
  ai: AiReceptionistService;
}

export function createApp(overrides?: Partial<AppConfig>): AppContext {
  const config: AppConfig = { ...loadConfig(), ...overrides };
  const store = createDataStore(config);
  const n8n = new N8nIntegration(config);
  const whatsapp = new WhatsAppIntegration(config);
  const calendar = new GoogleCalendarIntegration(config);
  const ai = new AiReceptionistService(config, store, calendar);

  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.frontendUrl.split(',').map((s) => s.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (_req, res) => {
    const db = await store.checkHealth();
    res.json({
      ok: db.ok,
      demo_mode: config.demoMode,
      store_mode: db.mode,
      detail: db.detail,
      timezone: config.timezone,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter(config, store));
  app.use('/api/public', createPublicRouter(config, store, ai, n8n, calendar));
  app.use('/api/admin', createAdminRouter(config, store, ai, n8n, whatsapp, calendar));
  app.use('/api/webhooks', createWebhooksRouter(config, store));

  app.use(errorHandler);

  return { app, config, store, ai };
}
