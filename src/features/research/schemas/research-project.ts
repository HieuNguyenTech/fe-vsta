import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';
import { RESEARCH_PROJECT_STATUSES } from '../kinds';

/** A year box holds a year, or nothing. */
const optionalYear = (message: string) => z.string().regex(/^(\d{4})?$/, message);

export function getResearchProjectSchema(t: DashboardDictionary['validation']) {
  /** Vietnamese is the fallback of every language, so the English may stay empty. */
  const localized = (max: number, required: boolean) =>
    z.object({
      vi: required
        ? z.string().trim().min(1, t.nameRequired).max(max, t.nameTooLong)
        : z.string().trim().max(max, t.nameTooLong),
      en: z.string().trim().max(max, t.nameTooLong)
    });

  return z
    .object({
      title: localized(500, true),
      code: z.string().trim().max(100, t.nameTooLong),
      status: z.enum(RESEARCH_PROJECT_STATUSES),
      field: localized(200, false),
      leader: z.string().trim().max(200, t.nameTooLong),
      hostOrganization: localized(300, false),
      startYear: optionalYear(t.dateInvalid),
      endYear: optionalYear(t.dateInvalid),
      objective: localized(5000, false),
      contents: z.array(localized(1000, true)),
      progress: z.array(
        z.object({
          year: z.string().regex(/^\d{4}$/, t.dateInvalid),
          title: localized(300, true),
          status: z.enum(RESEARCH_PROJECT_STATUSES)
        })
      ),
      related: z.array(z.string()),
      isPublished: z.boolean()
    })
    .refine((v) => !v.startYear || !v.endYear || Number(v.endYear) >= Number(v.startYear), {
      path: ['endYear'],
      message: t.dateInvalid
    });
}

export type ResearchProjectFormValues = z.infer<ReturnType<typeof getResearchProjectSchema>>;
