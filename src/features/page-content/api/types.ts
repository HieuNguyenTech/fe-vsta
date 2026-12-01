import type { Locale } from '@/i18n/config';

export type LocalizedText = Record<Locale, string>;

export type PageContent = {
  key: string;
  /** A short summary shown above the content. */
  description: LocalizedText;
  /** Empty when the page has no cover image. */
  coverImageUrl: string;
  coverCaption: LocalizedText;
  content: LocalizedText;
  /** `null` while the page has never been saved. */
  updatedAt: string | null;
};

export type PageContentPayload = Omit<PageContent, 'key' | 'updatedAt'>;
