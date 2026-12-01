import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

// Same limits as the backend's introduction category DTO.
export function getIntroductionCategorySchema(t: DashboardDictionary['validation']) {
  const name = z.string().trim().min(1, t.nameRequired).max(200, t.nameTooLong);
  const slug = z
    .string()
    .max(100, t.slugTooLong)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, t.slugFormat);
  const content = z.string().max(100000, t.contentTooLong);
  const description = z.string().trim().max(500, t.descriptionMax);
  const caption = z.string().trim().max(200, t.captionMax);
  // The form counts positions from 1; the backend stores them from 0 (0–100000).
  const orderError = t.orderRange;

  return z.object({
    name: z.object({ vi: name, en: name }),
    slug: z.object({ vi: slug, en: slug }),
    description: z.object({ vi: description, en: description }),
    coverImageUrl: z.string(),
    coverCaption: z.object({ vi: caption, en: caption }),
    content: z.object({ vi: content, en: content }),
    order: z
      .number({ error: orderError })
      .int(orderError)
      .min(1, orderError)
      .max(100001, orderError)
  });
}

export type IntroductionCategoryFormValues = z.infer<
  ReturnType<typeof getIntroductionCategorySchema>
>;
