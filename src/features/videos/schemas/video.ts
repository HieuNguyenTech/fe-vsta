import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';
import { VIDEO_TYPES } from '../video-types';

export function getVideoSchema(t: DashboardDictionary['validation']) {
  const orderError = t.bannerOrderRange;

  return z.object({
    title: z.string().trim().min(1, t.nameRequired).max(200, t.nameTooLong),
    type: z.enum(VIDEO_TYPES),
    duration: z
      .string()
      .trim()
      .regex(/^([0-9]{1,2}(:[0-5][0-9]){1,2})?$/, t.durationFormat),
    description: z.string().trim().max(2000, t.descriptionTooLong),
    videoUrl: z
      .string()
      .trim()
      .min(1, t.urlFormat)
      .max(2000, t.urlTooLong)
      .regex(/^https?:\/\/\S+$/, t.urlFormat),
    order: z
      .number({ error: orderError })
      .int(orderError)
      .min(1, orderError)
      .max(100000, orderError)
  });
}

export type VideoFormValues = z.infer<ReturnType<typeof getVideoSchema>>;
