import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { interpolate } from '@/i18n/format';
import { slugify } from './slugify';

export type SeoStatus = 'good' | 'warning' | 'error';

export type SeoCheck = { status: SeoStatus; message: string };

export type SeoInput = {
  title: string;
  slug: string;
  description: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string[];
  hasImage: boolean;
};

const MIN_WORDS = 300;

function toText(html: string) {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

type SeoMessages = DashboardDictionary['seo'];

function checkLength(
  t: SeoMessages,
  label: string,
  value: string,
  min: number,
  max: number
): SeoCheck {
  const { length } = value.trim();
  if (length === 0) return { status: 'error', message: interpolate(t.missing, { label }) };
  if (length < min || length > max) {
    return { status: 'warning', message: interpolate(t.badLength, { label, length, min, max }) };
  }
  return { status: 'good', message: interpolate(t.goodLength, { label, length }) };
}

function checkKeyword(t: SeoMessages, place: string, found: boolean): SeoCheck {
  return found
    ? { status: 'good', message: interpolate(t.keywordFound, { place }) }
    : { status: 'error', message: interpolate(t.keywordMissing, { place }) };
}

/**
 * A quick editorial checklist for one language, computed in the browser.
 * The first keyword is the main one. It is a writing aid, not a search ranking.
 */
export function analyzeSeo(input: SeoInput, t: SeoMessages) {
  // A page without its own SEO text is described by the post's title and summary.
  const title = input.seoTitle.trim() || input.title;
  const description = input.seoDescription.trim() || input.description;
  const text = toText(input.content);
  const words = text ? text.split(' ').length : 0;
  const keyword = input.seoKeywords[0]?.trim().normalize().toLocaleLowerCase() ?? '';
  const includes = (value: string) => value.normalize().toLocaleLowerCase().includes(keyword);

  const checks: SeoCheck[] = [
    checkLength(t, t.seoTitle, title, 30, 60),
    checkLength(t, t.seoDescription, description, 70, 160),
    input.slug ? { status: 'good', message: t.hasSlug } : { status: 'error', message: t.noSlug },
    words >= MIN_WORDS
      ? { status: 'good', message: interpolate(t.goodWords, { words }) }
      : {
          status: words === 0 ? 'error' : 'warning',
          message: interpolate(t.fewWords, { words, min: MIN_WORDS })
        },
    input.hasImage
      ? { status: 'good', message: t.hasImage }
      : { status: 'warning', message: t.noImage }
  ];
  if (keyword) {
    checks.push(
      checkKeyword(t, t.places.title, includes(title)),
      checkKeyword(t, t.places.description, includes(description)),
      checkKeyword(t, t.places.slug, input.slug.includes(slugify(keyword))),
      checkKeyword(t, t.places.content, includes(text))
    );
  } else {
    checks.push({ status: 'error', message: t.noKeyword });
  }

  const points = { good: 1, warning: 0.5, error: 0 };
  const score = checks.reduce((total, check) => total + points[check.status], 0);
  return { checks, score: Math.round((score / checks.length) * 100), hasKeyword: !!keyword };
}
