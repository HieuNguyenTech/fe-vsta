import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';
import { PUBLICATION_KINDS } from '../kinds';

/**
 * The form keeps every number as text, so an empty box means "none"; `toPayload` turns the
 * values into what the backend takes.
 */
export function getPublicationSchema(t: DashboardDictionary['validation']) {
  return z.object({
    title: z.string().trim().min(1, t.nameRequired).max(300, t.nameTooLong),
    kind: z.enum(PUBLICATION_KINDS),
    year: z
      .string()
      .trim()
      .regex(/^([0-9]{4})?$/, t.yearFormat),
    pageCount: z
      .string()
      .trim()
      .regex(/^([0-9]{1,6})?$/, t.pageCountFormat),
    description: z.string().trim().max(1000, t.descriptionTooLong),
    about: z.string().trim().max(10000, t.descriptionTooLong),
    stats: z.array(
      z.object({
        value: z.string().trim().min(1, t.nameRequired).max(30, t.nameTooLong),
        label: z.string().trim().min(1, t.nameRequired).max(80, t.nameTooLong)
      })
    ),
    chapters: z.array(
      z.object({
        title: z.string().trim().min(1, t.nameRequired).max(300, t.nameTooLong),
        page: z
          .string()
          .trim()
          .regex(/^[0-9]{1,6}$/, t.pageCountFormat)
      })
    ),
    excerpts: z.array(
      z.object({
        label: z.string().trim().max(80, t.nameTooLong),
        text: z.string().trim().min(1, t.nameRequired).max(600, t.descriptionTooLong)
      })
    ),
    related: z.array(z.string()),
    order: z
      .number({ error: t.bannerOrderRange })
      .int(t.bannerOrderRange)
      .min(1, t.bannerOrderRange)
      .max(100000, t.bannerOrderRange)
  });
}

export type PublicationFormValues = z.infer<ReturnType<typeof getPublicationSchema>>;
