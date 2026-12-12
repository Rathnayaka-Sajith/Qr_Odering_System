import { z } from 'zod';

const withinBcryptLimit = (value: string) => Buffer.byteLength(value) <= 72;

// Username or email, as typed in the single login field.
export const adminIdentifierSchema = z.string().trim().toLowerCase().min(1).max(255);

export const adminLoginSchema = z.object({
  email: adminIdentifierSchema,
  password: z.string().min(1).refine(withinBcryptLimit),
});

export const adminEmailSchema = z.string().trim().toLowerCase().max(255)
  .pipe(z.email('Enter a valid email address.'));

// No "@", so the login field can always tell a username from an email.
export const adminUsernameSchema = z.string().trim().toLowerCase()
  .regex(/^[a-z0-9._-]{3,64}$/, 'Username must be 3 to 64 characters: letters, numbers, dots, dashes or underscores.');

export const adminPasswordSchema = z.string()
  .min(8, 'Password must be at least 8 characters.')
  .refine(withinBcryptLimit, 'Password must be at most 72 bytes.')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.');

export const adminActivationSchema = z.object({
  email: adminEmailSchema,
  username: adminUsernameSchema,
  password: adminPasswordSchema,
  confirmPassword: z.string(),
}).superRefine((data, ctx) => {
  if (data.password !== data.confirmPassword) {
    ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match.' });
  }
  if (data.password.toLowerCase() === data.username) {
    ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password must not be the same as the username.' });
  }
});

// ── Password recovery ───────────────────────────────────────────────────────
export const adminForgotPasswordSchema = z.object({ email: adminEmailSchema });

export const adminResetCodeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.'),
});

export const adminResetPasswordSchema = z.object({
  password: adminPasswordSchema,
  confirmPassword: z.string(),
}).superRefine((data, ctx) => {
  if (data.password !== data.confirmPassword) {
    ctx.addIssue({ code: 'custom', path: ['confirmPassword'], message: 'Passwords do not match.' });
  }
});

export function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    errors[key] ??= issue.message;
  }
  return errors;
}
