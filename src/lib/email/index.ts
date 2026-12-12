import { createBrevoProvider } from './brevo';
import { EmailDeliveryError, type EmailMessage, type EmailProvider, type EmailReceipt } from './types';

export { EmailDeliveryError, type EmailMessage, type EmailProvider, type EmailReceipt };

// Reads the provider from environment variables (never from code):
//   EMAIL_PROVIDER      brevo
//   BREVO_API_KEY       Brevo API key (SMTP & API -> API keys; not the SMTP key)
//   EMAIL_FROM_ADDRESS  sender verified in Brevo
//   EMAIL_FROM_NAME     display name, defaults to "Q MENU"
// Returns null when email is not configured, so callers can fail closed.
export function getEmailProvider(env: NodeJS.ProcessEnv = process.env): EmailProvider | null {
  const provider = env.EMAIL_PROVIDER?.trim().toLowerCase();
  const fromAddress = env.EMAIL_FROM_ADDRESS?.trim();
  const fromName = env.EMAIL_FROM_NAME?.trim() || 'Q MENU';
  if (!provider || !fromAddress) return null;

  if (provider === 'brevo') {
    const apiKey = env.BREVO_API_KEY?.trim();
    return apiKey ? createBrevoProvider({ apiKey, fromAddress, fromName }) : null;
  }
  return null;
}

export function isEmailConfigured(env: NodeJS.ProcessEnv = process.env) {
  return getEmailProvider(env) !== null;
}

export async function sendEmail(message: EmailMessage): Promise<EmailReceipt> {
  const provider = getEmailProvider();
  if (!provider) throw new EmailDeliveryError('Email is not configured.');
  return provider.send(message);
}
