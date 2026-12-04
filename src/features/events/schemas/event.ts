import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { DATE_TIME_VALUE_PATTERN, DATE_VALUE_PATTERN, TIME_VALUE_PATTERN } from '@/lib/date-input';
import * as z from 'zod';

const localized = <T extends z.ZodType>(schema: T) => z.object({ vi: schema, en: schema });

/** Same limit as the backend. */
export const MAX_ITEMS = 50;

// Same limits as the backend's event DTOs.
function getFields(t: DashboardDictionary['validation']) {
  return {
    requiredText: (message: string) => z.string().trim().min(1, message).max(200, t.max200),
    slug: z
      .string()
      .max(100, t.slugTooLong)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, t.slugFormat),
    caption: z.string().trim().max(200, t.max200),
    description: z.string().trim().max(500, t.max500)
  };
}

export function getEventSchema(t: DashboardDictionary['validation']) {
  const { requiredText, slug, caption, description } = getFields(t);
  const capacityError = t.capacityRange;

  return z
    .object({
      status: z.enum(['draft', 'published']),
      title: localized(requiredText(t.titleRequired)),
      slug: localized(slug),
      description: localized(description),
      content: localized(z.string().max(100000, t.contentTooLong)),
      coverImageUrl: z.string(),
      /** `YYYY-MM-DDTHH:mm`, in Vietnam time. */
      startAt: z.string().regex(DATE_TIME_VALUE_PATTERN, t.dateTimeRequired),
      endAt: z.string().regex(DATE_TIME_VALUE_PATTERN, t.dateTimeRequired),
      venue: localized(caption),
      city: localized(caption),
      organizer: localized(caption),
      fee: localized(caption),
      agenda: z
        .array(
          z.object({
            time: z.string().regex(TIME_VALUE_PATTERN, t.timeRequired),
            title: localized(requiredText(t.titleRequired))
          })
        )
        .max(MAX_ITEMS, t.maxEventItems),
      speakers: z
        .array(
          z.object({
            memberId: z.string().optional(),
            avatarUrl: z.string(),
            /** A chosen picture: uploaded on submit, only its address is saved. */
            avatarFile: z.custom<File[] | undefined>().optional(),
            name: requiredText(t.nameRequired),
            organization: localized(caption)
          })
        )
        .max(MAX_ITEMS, t.maxEventItems),
      registrationEnabled: z.boolean(),
      registrationNote: localized(description),
      /** `YYYY-MM-DD`, or empty for none. An unfinished date must not be saved as none. */
      registrationDeadline: z
        .string()
        .refine((value) => value === '' || DATE_VALUE_PATTERN.test(value), t.dateInvalid),
      /** Empty for no limit. */
      capacity: z
        .number({ error: capacityError })
        .int(capacityError)
        .min(1, capacityError)
        .max(100000, capacityError)
        .optional()
    })
    .refine(
      ({ startAt, endAt }) =>
        // Unfinished dates are reported by their own fields.
        !DATE_TIME_VALUE_PATTERN.test(startAt) ||
        !DATE_TIME_VALUE_PATTERN.test(endAt) ||
        endAt >= startAt,
      { path: ['endAt'], message: t.endBeforeStart }
    );
}

export type EventFormValues = z.infer<ReturnType<typeof getEventSchema>>;
