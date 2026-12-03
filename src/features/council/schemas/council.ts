import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

/**
 * Vietnamese is required where a row would be empty without it; English may stay empty, and
 * the website then shows the Vietnamese text.
 */
export function getCouncilSchema(t: DashboardDictionary['validation']) {
  const text = (max: number, required: boolean) =>
    z.object({
      vi: required
        ? z.string().trim().min(1, t.nameRequired).max(max, t.nameTooLong)
        : z.string().trim().max(max, t.nameTooLong),
      en: z.string().trim().max(max, t.nameTooLong)
    });
  const short = (required = false) => text(300, required);
  const long = () => text(1500, false);

  return z.object({
    description: long(),
    expertsEyebrow: short(),
    expertsTitle: short(),
    experts: z
      .array(
        z.object({
          name: short(true),
          field: short(),
          organization: short(),
          avatarUrl: z.string().max(2000, t.urlTooLong)
        })
      )
      .max(60, t.tooManyRows),
    processTitle: short(),
    steps: z.array(z.object({ title: short(true), description: long() })).max(20, t.tooManyRows)
  });
}

export type CouncilFormValues = z.infer<ReturnType<typeof getCouncilSchema>>;
