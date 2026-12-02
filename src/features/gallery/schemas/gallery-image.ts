import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

export function getGalleryImageSchema(t: DashboardDictionary['validation']) {
  const orderError = t.bannerOrderRange;

  return z.object({
    title: z.string().trim().max(200, t.nameTooLong),
    description: z.string().trim().max(2000, t.descriptionTooLong),
    imageUrl: z
      .string()
      .trim()
      .max(2000, t.urlTooLong)
      .regex(/^https?:\/\/\S+$/, t.urlFormat),
    order: z
      .number({ error: orderError })
      .int(orderError)
      .min(1, orderError)
      .max(100000, orderError)
  });
}

export type GalleryImageFormValues = z.infer<ReturnType<typeof getGalleryImageSchema>>;
