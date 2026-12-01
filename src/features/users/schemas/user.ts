import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

// Same limits as the backend's user DTO. The password limit is in bytes (bcrypt).
const isValidPassword = (value: string) => {
  const bytes = new TextEncoder().encode(value).length;
  return bytes >= 12 && bytes <= 72;
};

export function getUserSchema(isEdit: boolean, t: DashboardDictionary['validation']) {
  return z.object({
    email: z.email(t.email),
    name: z.string().trim().min(1, t.nameRequired).max(100, t.nameTooLong),
    // When editing, an empty password keeps the current one.
    password: z
      .string()
      .refine((value) => (isEdit && value === '') || isValidPassword(value), t.passwordLength),
    roleIds: z.array(z.string()),
    disabled: z.boolean()
  });
}

export type UserFormValues = z.infer<ReturnType<typeof getUserSchema>>;
