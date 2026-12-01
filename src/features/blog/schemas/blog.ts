import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

const localized = <T extends z.ZodType>(schema: T) => z.object({ vi: schema, en: schema });

// Same limits as the backend's blog DTOs.
function getFields(t: DashboardDictionary['validation']) {
  return {
    requiredText: (message: string) => z.string().trim().min(1, message).max(200, t.max200),
    slug: z
      .string()
      .max(100, t.slugTooLong)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, t.slugFormat),
    description: z.string().trim().max(500, t.max500)
  };
}

export function getBlogPostSchema(t: DashboardDictionary['validation']) {
  const { requiredText, slug, description } = getFields(t);
  const caption = z.string().trim().max(200, t.max200);
  const content = z.string().max(100000, t.contentTooLong);
  // Checked on the list as a whole, whose field is the one that shows errors.
  const words = z
    .array(z.string())
    .max(30, t.maxItems)
    .refine((items) => items.every((item) => item.length <= 100), t.maxItemLength);

  return z.object({
    categoryId: z.string().min(1, t.categoryRequired),
    status: z.enum(['draft', 'published']),
    title: localized(requiredText(t.titleRequired)),
    slug: localized(slug),
    description: localized(description),
    content: localized(content),
    tags: localized(words),
    coverImageUrl: z.string(),
    featuredImageUrl: z.string(),
    seoImageUrl: z.string(),
    seoTitle: localized(caption),
    seoDescription: localized(description),
    seoKeywords: localized(words),
    relatedPostIds: z.array(z.string()).max(10, t.maxRelated)
  });
}

export type BlogPostFormValues = z.infer<ReturnType<typeof getBlogPostSchema>>;

export function getBlogCategorySchema(t: DashboardDictionary['validation']) {
  const { requiredText, slug, description } = getFields(t);
  // The form counts positions from 1; the backend stores them from 0 (0–100000).
  const orderError = t.orderRange;

  return z.object({
    name: localized(requiredText(t.nameRequired)),
    slug: localized(slug),
    description: localized(description),
    order: z
      .number({ error: orderError })
      .int(orderError)
      .min(1, orderError)
      .max(100001, orderError)
  });
}

export type BlogCategoryFormValues = z.infer<ReturnType<typeof getBlogCategorySchema>>;
