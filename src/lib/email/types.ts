// Provider-neutral email types. Auth code depends only on these, so the
// provider (Brevo today) can be replaced without touching the auth flows.

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  tags?: string[];
};

export type EmailReceipt = {
  /** The provider's id for the accepted message, useful for tracing delivery. */
  messageId?: string;
};

export interface EmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<EmailReceipt>;
}

// Thrown for any delivery failure. Messages never contain email bodies, codes or keys.
export class EmailDeliveryError extends Error {
  constructor(message: string, readonly status?: number, readonly providerCode?: string) {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}
