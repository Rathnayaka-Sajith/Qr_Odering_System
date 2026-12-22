import type { EmailMessage } from '../types';

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

// Simple, table-based layout so it renders the same in Gmail, Outlook and phones.
export function passwordResetCodeEmail(input: { to: string; name: string; code: string; expiresInSeconds: number }): EmailMessage {
  const name = escapeHtml(input.name || 'there');
  const code = escapeHtml(input.code);
  const seconds = input.expiresInSeconds;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Q MENU password reset code</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;">
        <tr><td style="background:#f97316;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:bold;letter-spacing:1px;">Q MENU</td></tr>
        <tr><td style="padding:28px;">
          <p style="margin:0 0 16px;font-size:16px;">Hi ${name},</p>
          <p style="margin:0 0 20px;font-size:15px;line-height:1.5;">We received a request to reset the password for your Q MENU restaurant staff account. Enter this verification code to continue:</p>
          <p style="margin:0 0 20px;text-align:center;">
            <span style="display:inline-block;padding:14px 24px;background:#fff7ed;border:1px solid #fdba74;border-radius:12px;font-size:32px;font-weight:bold;letter-spacing:8px;color:#c2410c;">${code}</span>
          </p>
          <p style="margin:0 0 12px;font-size:14px;line-height:1.5;">This code expires in <strong>${seconds} seconds</strong> and can be used only once.</p>
          <p style="margin:0;font-size:14px;line-height:1.5;color:#52525b;">If you didn't ask to reset your password, you can ignore this email. Your password won't change. Never share this code with anyone; Q MENU staff will never ask for it.</p>
        </td></tr>
        <tr><td style="padding:16px 28px;background:#fafafa;font-size:12px;color:#71717a;">Q MENU &middot; Restaurant staff account security</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return {
    to: input.to,
    subject: 'Your Q MENU password reset code',
    html,
    tags: ['admin-password-reset'],
  };
}
