import * as z from 'zod';
import type { DashboardDictionary } from '@/i18n/dashboard/config';

// The same limits as the backend's `CreateMemberDto`; the inputs stop at the same lengths.
export function getMemberSchema(t: DashboardDictionary['validation']) {
  return z.object({
    name: z.string().trim().min(1, t.nameRequired).max(200, t.nameTooLong),
    slug: z
      .string()
      .trim()
      .max(200)
      .refine((value) => !value || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value), 'Slug không hợp lệ'),
    taxCode: z.string().trim().max(20),
    email: z.string().trim().max(254).pipe(z.email(t.email)),
    phone: z.string().trim().min(1, t.phoneRequired).max(30),
    province: z.string(),
    field: z.string(),
    introduction: z.string().trim().max(5000),
    joinedYear: z.number().int(t.yearRange).min(1900, t.yearRange).max(2100, t.yearRange).optional()
  });
}

export type MemberFormValues = z.input<ReturnType<typeof getMemberSchema>>;
