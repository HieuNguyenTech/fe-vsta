import type { Locale } from '@/i18n/config';

export type LocalizedText = Record<Locale, string>;

/** One page under the introduction menu. */
export type IntroductionCategory = {
  id: string;
  name: LocalizedText;
  slug: LocalizedText;
  /** A short summary shown above the content. */
  description: LocalizedText;
  /** Empty when the page has no cover image. */
  coverImageUrl: string;
  coverCaption: LocalizedText;
  content: LocalizedText;
  order: number;
  updatedAt: string;
};

/** The fixed parent menu entry and its pages, in menu order. */
export type Introduction = {
  slug: LocalizedText;
  categories: IntroductionCategory[];
};

export type IntroductionCategoryPayload = Omit<IntroductionCategory, 'id' | 'updatedAt'>;
