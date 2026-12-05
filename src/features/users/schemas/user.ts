import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { isValidPassword } from '@/lib/password';
import * as z from 'zod';

// Same limits as the backend's user DTO.
export function getUserSchema(isEdit: boolean, t: DashboardDictionary['validation']) {
  return z.object({
    email: z.email(t.email),
    name: z.string().trim().min(1, t.nameRequired).max(100, t.nameTooLong),
    // When editing, an empty password keeps the current one.
    password: z
      .string()
      .refine((value) => (isEdit && value === '') || isValidPassword(value), t.passwordRules),
    roleIds: z.array(z.string()),
    disabled: z.boolean()
  });
}

export type UserFormValues = z.infer<ReturnType<typeof getUserSchema>>;
