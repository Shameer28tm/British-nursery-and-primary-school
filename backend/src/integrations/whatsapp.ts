import { AppConfig } from '../config/env.js';

export interface WhatsAppSendResult {
  sent: boolean;
  status: 'simulated_demo' | 'sent' | 'suppressed' | 'disabled' | 'failed';
  reason?: string;
}

export class WhatsAppIntegration {
  constructor(private readonly config: AppConfig) {}

  getStatus(): { configured: boolean; enabled: boolean; reason: string } {
    if (this.config.demoMode) {
      return {
        configured: false,
        enabled: false,
        reason: 'Demo Mode active — no external WhatsApp messages are ever sent.',
      };
    }
    if (!this.config.whatsappVerified) {
      return {
        configured: Boolean(this.config.whatsappAccessToken),
        enabled: false,
        reason: 'Disabled until WHATSAPP_BUSINESS_CONFIG_VERIFIED=true after Meta approval.',
      };
    }
    if (!this.config.whatsappAccessToken || !this.config.whatsappPhoneNumberId) {
      return {
        configured: false,
        enabled: false,
        reason: 'Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID.',
      };
    }
    return {
      configured: true,
      enabled: true,
      reason: 'WhatsApp Cloud API configured and verified.',
    };
  }

  /**
   * Sends an outbound WhatsApp message ONLY when:
   * - Not in demo mode
   * - Business config is verified
   * - Parent has opted in and is not suppressed
   * - Either within 24h customer-initiated window or using an approved template
   */
  async sendMessage(params: {
    toPhone: string;
    body: string;
    optedIn: boolean;
    suppressed: boolean;
    within24hWindow: boolean;
    templateName?: string;
  }): Promise<WhatsAppSendResult> {
    if (params.suppressed || !params.optedIn) {
      return {
        sent: false,
        status: 'suppressed',
        reason: 'Recipient opted out or lacks explicit WhatsApp opt-in consent.',
      };
    }

    if (this.config.demoMode) {
      return {
        sent: false,
        status: 'simulated_demo',
        reason: 'DEMO MODE: External WhatsApp delivery suppressed.',
      };
    }

    if (
      !this.config.whatsappVerified ||
      !this.config.whatsappAccessToken ||
      !this.config.whatsappPhoneNumberId
    ) {
      return {
        sent: false,
        status: 'disabled',
        reason: 'WhatsApp business configuration is not verified or missing credentials.',
      };
    }

    if (!params.within24hWindow && !params.templateName) {
      return {
        sent: false,
        status: 'suppressed',
        reason: 'Outside 24-hour Meta messaging window without an approved template.',
      };
    }

    const endpoint = `https://graph.facebook.com/v21.0/${this.config.whatsappPhoneNumberId}/messages`;
    const payload = params.templateName
      ? {
          messaging_product: 'whatsapp',
          to: params.toPhone.replace('+', ''),
          type: 'template',
          template: {
            name: params.templateName,
            language: { code: 'en' },
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: params.toPhone.replace('+', ''),
          type: 'text',
          text: { body: params.body },
        };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.whatsappAccessToken}`,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        return {
          sent: false,
          status: 'failed',
          reason: `Meta API returned HTTP ${response.status}`,
        };
      }
      return { sent: true, status: 'sent' };
    } catch (err) {
      return {
        sent: false,
        status: 'failed',
        reason: err instanceof Error ? err.message : 'WhatsApp delivery error',
      };
    }
  }
}
