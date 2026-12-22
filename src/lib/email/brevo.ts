import { EmailDeliveryError, type EmailMessage, type EmailProvider, type EmailReceipt } from './types';

// Brevo transactional email API: https://developers.brevo.com/reference/send-transac-email
const BREVO_SEND_URL = 'https://api.brevo.com/v3/smtp/email';
const TIMEOUT_MS = 10_000;

export type BrevoConfig = {
  apiKey: string;
  fromAddress: string;
  fromName: string;
};

export function createBrevoProvider(config: BrevoConfig): EmailProvider {
  return {
    name: 'brevo',
    async send(message: EmailMessage): Promise<EmailReceipt> {
      let response: Response;
      try {
        response = await fetch(BREVO_SEND_URL, {
          method: 'POST',
          headers: {
            'api-key': config.apiKey,
            'content-type': 'application/json',
            accept: 'application/json',
          },
          body: JSON.stringify({
            sender: { email: config.fromAddress, name: config.fromName },
            to: [{ email: message.to }],
            subject: message.subject,
            htmlContent: message.html,
            tags: message.tags,
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
      } catch (error) {
        const reason = error instanceof Error ? error.name : 'unknown';
        throw new EmailDeliveryError(`Brevo request failed (${reason}).`);
      }

      if (response.status === 201 || response.status === 202) {
        const accepted = await response.json().catch(() => null) as { messageId?: string } | null;
        return { messageId: accepted?.messageId };
      }

      // Brevo errors look like {"code": "...", "message": "..."}; neither contains the API key.
      const body = await response.json().catch(() => null) as { code?: string; message?: string } | null;
      throw new EmailDeliveryError(
        `Brevo rejected the email (HTTP ${response.status}${body?.code ? `, ${body.code}` : ''}${body?.message ? `: ${body.message}` : ''}).`,
        response.status,
        body?.code,
      );
    },
  };
}
