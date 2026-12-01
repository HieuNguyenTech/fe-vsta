import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

// Same limits as the introduction pages.
export function getPageContentSchema(t: DashboardDictionary['validation']) {
  const description = z.string().trim().max(500, t.descriptionMax);
  const caption = z.string().trim().max(200, t.captionMax);
  const content = z.string().max(100000, t.contentTooLong);

  return z.object({
    description: z.object({ vi: description, en: description }),
    coverImageUrl: z.string(),
    coverCaption: z.object({ vi: caption, en: caption }),
    content: z.object({ vi: content, en: content })
  });
}

export type PageContentFormValues = z.infer<ReturnType<typeof getPageContentSchema>>;
