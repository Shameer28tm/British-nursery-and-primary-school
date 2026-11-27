import crypto from 'node:crypto';
import { AppConfig } from '../config/env.js';

export interface N8nDispatchResult {
  dispatched: boolean;
  status: 'simulated_demo' | 'sent' | 'disabled' | 'failed';
  idempotencyKey: string;
  error?: string;
}

export class N8nIntegration {
  constructor(private readonly config: AppConfig) {}

  getStatus(): { configured: boolean; enabled: boolean; reason: string } {
    if (this.config.demoMode) {
      return {
        configured: Boolean(this.config.n8nWebhookBaseUrl),
        enabled: false,
        reason: 'Demo Mode active — external n8n webhooks are simulated locally.',
      };
    }
    if (!this.config.n8nWebhookBaseUrl || !this.config.n8nWebhookSecret) {
      return {
        configured: false,
        enabled: false,
        reason: 'N8N_WEBHOOK_BASE_URL or N8N_WEBHOOK_SECRET is not configured.',
      };
    }
    return {
      configured: true,
      enabled: true,
      reason: 'n8n webhook dispatcher configured.',
    };
  }

  async dispatchEvent(
    workflowPath: string,
    payload: Record<string, unknown>,
    idempotencyKey: string,
  ): Promise<N8nDispatchResult> {
    if (this.config.demoMode) {
      return {
        dispatched: false,
        status: 'simulated_demo',
        idempotencyKey,
      };
    }

    if (!this.config.n8nWebhookBaseUrl || !this.config.n8nWebhookSecret) {
      return {
        dispatched: false,
        status: 'disabled',
        idempotencyKey,
        error: 'n8n credentials are not configured.',
      };
    }

    const url = `${this.config.n8nWebhookBaseUrl.replace(/\/$/, '')}/${workflowPath.replace(/^\//, '')}`;
    const body = JSON.stringify({ ...payload, idempotency_key: idempotencyKey });
    const signature = crypto
      .createHmac('sha256', this.config.n8nWebhookSecret)
      .update(body)
      .digest('hex');

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [this.config.n8nWebhookAuthHeader]: signature,
          'x-idempotency-key': idempotencyKey,
        },
        body,
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        return {
          dispatched: false,
          status: 'failed',
          idempotencyKey,
          error: `n8n webhook responded with HTTP ${response.status}`,
        };
      }

      return { dispatched: true, status: 'sent', idempotencyKey };
    } catch (err) {
      return {
        dispatched: false,
        status: 'failed',
        idempotencyKey,
        error: err instanceof Error ? err.message : 'n8n request failed',
      };
    }
  }
}
