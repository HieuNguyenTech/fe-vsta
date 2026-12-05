import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

const localized = <T extends z.ZodType>(schema: T) => z.object({ vi: schema, en: schema });

// Same limits as the backend's banner DTO.
export function getBannerSchema(t: DashboardDictionary['validation']) {
  const orderError = t.bannerOrderRange;
  const caption = z.string().trim().max(200, t.max200);
  const description = z.string().trim().max(500, t.max500);
  const link = z
    .string()
    .trim()
    .max(2000, t.urlTooLong)
    .regex(/^(|https?:\/\/\S+|\/(?!\/)\S*)$/, t.linkFormat);

  // A button needs both a text and a link in each language it is written in.
  const button = z
    .object({ text: localized(caption), url: localized(link) })
    .superRefine(({ text, url }, context) => {
      for (const locale of ['vi', 'en'] as const) {
        const hasText = !!text[locale].trim();
        if (hasText === !!url[locale].trim()) continue;
        context.addIssue({
          code: 'custom',
          path: [hasText ? 'url' : 'text', locale],
          message: hasText ? t.buttonLinkRequired : t.buttonTextRequired
        });
      }
    });

  return z.object({
    label: localized(caption),
    title: localized(caption),
    description: localized(description),
    primaryButton: button,
    secondaryButton: button,
    imageUrl: z
      .string()
      .trim()
      .max(2000, t.urlTooLong)
      .regex(/^https?:\/\/\S+$/, t.urlFormat),
    order: z
      .number({ error: orderError })
      .int(orderError)
      .min(1, orderError)
      .max(100000, orderError)
  });
}

export type BannerFormValues = z.infer<ReturnType<typeof getBannerSchema>>;
