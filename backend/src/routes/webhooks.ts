import crypto from 'node:crypto';
import { Router } from 'express';
import { AppConfig } from '../config/env.js';
import { DataStore } from '../services/store.js';

export function createWebhooksRouter(config: AppConfig, store: DataStore): Router {
  const router = Router();

  // Meta WhatsApp Webhook verification handshake
  router.get('/whatsapp', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (!config.whatsappVerified || !config.whatsappVerifyToken) {
      res.status(503).json({
        error: 'WhatsApp webhook is disabled until business verification and verify token are configured.',
      });
      return;
    }

    if (mode === 'subscribe' && token === config.whatsappVerifyToken) {
      res.status(200).send(challenge);
      return;
    }

    res.status(403).json({ error: 'Invalid WhatsApp verification token.' });
  });

  // Inbound WhatsApp webhook receiver (strictly gated)
  router.post('/whatsapp', async (req, res, next) => {
    try {
      if (config.demoMode || !config.whatsappVerified) {
        res.status(503).json({
          error: 'WhatsApp inbound webhook is disabled in demo mode or prior to business verification.',
        });
        return;
      }

      await store.logNotification({
        lead_id: null,
        channel: 'whatsapp',
        event_type: 'whatsapp_inbound_received',
        recipient: null,
        status: 'queued',
        idempotency_key: `wa-in-${Date.now()}`,
        payload: { received: true, has_entry: Boolean(req.body?.entry) },
        error_message: null,
      });

      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // Authenticated n8n workflow callback
  router.post('/n8n/callback', async (req, res, next) => {
    try {
      if (!config.n8nWebhookSecret) {
        res.status(503).json({ error: 'n8n webhook secret is not configured.' });
        return;
      }

      const providedSig = req.headers[config.n8nWebhookAuthHeader.toLowerCase()];
      if (typeof providedSig !== 'string') {
        res.status(401).json({ error: 'Missing n8n webhook authentication signature.' });
        return;
      }

      const expectedSig = crypto
        .createHmac('sha256', config.n8nWebhookSecret)
        .update(JSON.stringify(req.body ?? {}))
        .digest('hex');

      const providedBuf = Buffer.from(providedSig);
      const expectedBuf = Buffer.from(expectedSig);
      if (
        providedBuf.length !== expectedBuf.length ||
        !crypto.timingSafeEqual(providedBuf, expectedBuf)
      ) {
        res.status(401).json({ error: 'Invalid n8n webhook signature.' });
        return;
      }

      await store.logNotification({
        lead_id: typeof req.body?.lead_id === 'string' ? req.body.lead_id : null,
        channel: 'n8n_webhook',
        event_type: typeof req.body?.event_type === 'string' ? req.body.event_type : 'n8n_callback',
        recipient: null,
        status: 'sent',
        idempotency_key:
          typeof req.body?.idempotency_key === 'string' ? req.body.idempotency_key : null,
        payload: req.body ?? {},
        error_message: null,
      });

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
