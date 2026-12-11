import { z } from 'zod';

export const loginSchema = z.object({
  name: z.string().trim().min(1, 'Enter your username.'),
  password: z.string().min(1, 'Enter your password.'),
});

/** Only allow same-site relative redirects (prevents open redirects). */
export function safeRedirect(value: string | null): string {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/dashboard';
}
