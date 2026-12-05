import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { isValidPassword } from '@/lib/password';
import * as z from 'zod';

// Same limits as the backend's auth DTOs.
export function getProfileSchema(t: DashboardDictionary) {
  return z.object({
    name: z.string().trim().min(1, t.validation.nameRequired).max(100, t.validation.nameTooLong),
    phone: z
      .string()
      .trim()
      .max(20, t.account.phoneInvalid)
      .regex(/^[0-9+ ().-]*$/, t.account.phoneInvalid)
  });
}

export function getPasswordSchema(t: DashboardDictionary) {
  return z
    .object({
      currentPassword: z.string().min(1, t.account.currentPasswordRequired),
      newPassword: z.string().refine(isValidPassword, t.validation.passwordRules),
      confirmPassword: z.string()
    })
    .refine((value) => value.newPassword === value.confirmPassword, {
      path: ['confirmPassword'],
      message: t.account.passwordMismatch
    });
}
