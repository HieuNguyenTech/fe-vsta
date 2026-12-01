import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

// Same limits as the backend's banner DTO.
export function getBannerSchema(t: DashboardDictionary['validation']) {
  const orderError = t.bannerOrderRange;

  return z.object({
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

export type BannerFormValues = z.infer<ReturnType<typeof getBannerSchema>>;
