import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

const LINK = /^(https?:\/\/\S+|\/(?!\/)\S*)$/i;

/**
 * Vietnamese is required where a row would be empty without it; English may stay empty, and
 * the website then shows the Vietnamese text.
 */
export function getProcedureSchema(t: DashboardDictionary['validation']) {
  const text = (max: number, required: boolean) =>
    z.object({
      vi: required
        ? z.string().trim().min(1, t.nameRequired).max(max, t.nameTooLong)
        : z.string().trim().max(max, t.nameTooLong),
      en: z.string().trim().max(max, t.nameTooLong)
    });
  const short = (required = false) => text(300, required);
  const long = (required = false) => text(1500, required);
  const link = () => {
    const one = z
      .string()
      .trim()
      .max(2000, t.urlTooLong)
      .refine((value) => value === '' || LINK.test(value), t.linkFormat);
    return z.object({ vi: one, en: one });
  };

  return z.object({
    description: long(),
    infoCards: z.array(z.object({ label: short(true), value: long(true) })).max(12, t.tooManyRows),
    stepsTitle: short(),
    steps: z.array(z.object({ title: short(true), description: long() })).max(30, t.tooManyRows),
    filesTitle: short(),
    files: z
      .array(z.object({ title: short(true), description: long(), url: link() }))
      .max(30, t.tooManyRows),
    callout: z.object({
      title: short(),
      description: long(),
      buttonLabel: short(),
      buttonUrl: link()
    })
  });
}

export type ProcedureFormValues = z.infer<ReturnType<typeof getProcedureSchema>>;
