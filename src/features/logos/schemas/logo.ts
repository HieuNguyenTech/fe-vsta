import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

export function getLogoSchema(t: DashboardDictionary['validation'], linkRequired = false) {
  const orderError = t.bannerOrderRange;

  return z.object({
    name: z.string().trim().min(1, t.nameRequired).max(200, t.nameTooLong),
    imageUrl: z
      .string()
      .trim()
      .max(2000, t.urlTooLong)
      .regex(/^https?:\/\/\S+$/, t.urlFormat),
    // Optional: an empty string means "no link" and is sent as null.
    linkUrl: z
      .string()
      .trim()
      .max(2000, t.urlTooLong)
      .refine(
        (value) => (value === '' ? !linkRequired : /^https?:\/\/\S+$/.test(value)),
        t.urlFormat
      ),
    order: z
      .number({ error: orderError })
      .int(orderError)
      .min(1, orderError)
      .max(100000, orderError)
  });
}

export type LogoFormValues = z.infer<ReturnType<typeof getLogoSchema>>;
