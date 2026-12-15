import type { Metadata } from 'next';
import { DEFAULT_LOCALE, LOCALE_TAGS, LOCALES, type Locale } from '@/i18n/config';

export const SITE_NAME = 'VSTA';

/** The picture of a shared link whose page has none of its own. */
export const DEFAULT_SHARE_IMAGE = {
  url: '/og-vsta.jpg',
  width: 1200,
  height: 630,
  alt: 'Hiệp hội Thương mại Giống cây trồng Việt Nam (VSTA)'
};

type ShareMetadata = {
  locale: Locale;
  title: string;
  description?: string;
  /** The address of the page, without the domain. */
  path: string;
  /** The same page in each language, when its address is known in all of them. */
  languagePath?: (locale: Locale) => string;
  image?: string;
  keywords?: string[];
  article?: { publishedTime: string; modifiedTime: string };
};

/**
 * What search engines and link previews read. A page's `openGraph` replaces the one of the root
 * layout as a whole, so every public page builds a complete one here.
 */
export function shareMetadata({
  locale,
  title,
  description,
  path,
  languagePath,
  image,
  keywords,
  article
}: ShareMetadata): Metadata {
  const text = description?.replace(/\s+/g, ' ').trim().slice(0, 200) || undefined;
  const images = [image ? { url: image, alt: title } : DEFAULT_SHARE_IMAGE];
  const openGraph = {
    title,
    description: text,
    url: path,
    siteName: SITE_NAME,
    locale: LOCALE_TAGS[locale].replace('-', '_'),
    images
  };

  return {
    title: {
      absolute: title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`
    },
    description: text,
    keywords: keywords?.length ? keywords : undefined,
    alternates: {
      canonical: path,
      languages: languagePath
        ? {
            ...Object.fromEntries(LOCALES.map((item) => [item, languagePath(item)])),
            // For visitors whose language is neither of them.
            'x-default': languagePath(DEFAULT_LOCALE)
          }
        : undefined
    },
    openGraph: article
      ? { ...openGraph, type: 'article', ...article }
      : { ...openGraph, type: 'website' },
    twitter: { card: 'summary_large_image', title, description: text, images }
  };
}
