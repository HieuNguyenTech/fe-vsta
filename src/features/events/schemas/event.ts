import type { DashboardDictionary } from '@/i18n/dashboard/config';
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
      categoryId: z.string().min(1, t.categoryRequired),
      status: z.enum(['draft', 'published']),
      title: localized(requiredText(t.titleRequired)),
      slug: localized(slug),
      description: localized(description),
      content: localized(z.string().max(100000, t.contentTooLong)),
      coverImageUrl: z.string(),
      /** Values of `datetime-local` inputs, in Vietnam time. */
      startAt: z.string().min(1, t.dateTimeRequired),
      endAt: z.string().min(1, t.dateTimeRequired),
      venue: localized(caption),
      city: localized(caption),
      organizer: localized(caption),
      fee: localized(caption),
      agenda: z
        .array(
          z.object({
            time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, t.timeRequired),
            title: localized(requiredText(t.titleRequired))
          })
        )
        .max(MAX_ITEMS, t.maxEventItems),
      speakers: z
        .array(
          z.object({
            memberId: z.string(),
            name: requiredText(t.nameRequired),
            organization: localized(caption)
          })
        )
        .max(MAX_ITEMS, t.maxEventItems),
      registrationEnabled: z.boolean(),
      registrationNote: localized(description),
      /** `YYYY-MM-DD`, or empty for none. */
      registrationDeadline: z.string(),
      /** Empty for no limit. */
      capacity: z
        .number({ error: capacityError })
        .int(capacityError)
        .min(1, capacityError)
        .max(100000, capacityError)
        .optional()
    })
    .refine((value) => !value.startAt || !value.endAt || value.endAt >= value.startAt, {
      path: ['endAt'],
      message: t.endBeforeStart
    });
}

export type EventFormValues = z.infer<ReturnType<typeof getEventSchema>>;

export function getEventCategorySchema(t: DashboardDictionary['validation']) {
  const { requiredText, slug } = getFields(t);
  // The form counts positions from 1; the backend stores them from 0 (0–100000).
  const orderError = t.orderRange;

  return z.object({
    name: localized(requiredText(t.nameRequired)),
    slug: localized(slug),
    order: z
      .number({ error: orderError })
      .int(orderError)
      .min(1, orderError)
      .max(100001, orderError)
  });
}

export type EventCategoryFormValues = z.infer<ReturnType<typeof getEventCategorySchema>>;
