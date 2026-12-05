import { isValidPassword } from '@/lib/password';
import * as z from 'zod';

export function createForgotPasswordSchema(messages: { email: string }) {
  return z.object({ email: z.email(messages.email) });
}

export function createResetPasswordSchema(messages: {
  passwordRules: string;
  passwordMismatch: string;
}) {
  return z
    .object({
      newPassword: z.string().refine(isValidPassword, messages.passwordRules),
      confirmPassword: z.string()
    })
    .refine((value) => value.newPassword === value.confirmPassword, {
      path: ['confirmPassword'],
      message: messages.passwordMismatch
    });
}

export type ForgotPasswordValues = z.infer<ReturnType<typeof createForgotPasswordSchema>>;
export type ResetPasswordValues = z.infer<ReturnType<typeof createResetPasswordSchema>>;
