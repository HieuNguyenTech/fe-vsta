// Server only: reads the introduction menu for the public website.
import { cache } from 'react';
import sanitizeHtml from 'sanitize-html';
import { backendFetch } from '@/features/auth/server/backend';
import type { ApiResponse } from '@/lib/api-client';
import { isHtml } from '@/lib/rich-text';
import type { Introduction, IntroductionCategory } from './api/types';

const COLOR = [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^[a-z]+$/i];

const ALLOWED_TAGS = (
  'p br div span h1 h2 h3 h4 h5 h6 blockquote pre code strong b em i u s sub sup a hr ' +
  'ul ol li table caption colgroup col thead tbody tfoot tr th td img video figure figcaption'
).split(' ');

/** Removes scripts and anything else the editor is not meant to produce. */
export function sanitizeContent(html: string) {
  // The editor marks an empty line with U+FFFC, which some fonts draw as a box.
  return sanitizeHtml(html.replaceAll('\uFFFC', ''), {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      '*': ['style'],
      a: ['href', 'target', 'rel'],
      td: ['colspan', 'rowspan'],
      th: ['colspan', 'rowspan'],
      img: ['src', 'alt', 'width', 'loading', 'data-text-alignment'],
      video: ['src', 'width', 'controls', 'preload', 'playsinline', 'data-text-alignment'],
      figure: ['data-text-alignment']
    },
    allowedStyles: {
      '*': {
        'text-align': [/^(left|right|center|justify)$/],
        color: COLOR,
        'background-color': COLOR,
        'font-family': [/^[\w\s"',-]+$/],
        'font-size': [/^\d+(\.\d+)?(px|pt|em|rem|%)$/],
        'margin-left': [/^\d+(\.\d+)?px$/],
        width: [/^\d+(\.\d+)?(px|%)$/]
      }
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }),
      img: sanitizeHtml.simpleTransform('img', { loading: 'lazy' }),
      // The editor saves videos without controls, which visitors need to play them.
      video: sanitizeHtml.simpleTransform('video', {
        controls: '',
        preload: 'metadata',
        playsinline: ''
      })
    }
  });
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"'
};

/** The text of a page without its markup, short enough for a summary. */
export function toExcerpt(content: string) {
  const text = isHtml(content)
    ? // The space keeps the words of two blocks apart once the tags are gone.
      sanitizeHtml(content.replace(/<(br|\/p|\/h\d|\/li|\/td|\/th|\/figcaption)\b/gi, ' $&'), {
        allowedTags: [],
        allowedAttributes: {}
      }).replace(/&(amp|lt|gt|quot);/g, (entity) => ENTITIES[entity])
    : content;
  return text
    .replace(/[\s\uFFFC]+/g, ' ')
    .trim()
    .slice(0, 200);
}

/** Throws when the backend cannot answer. Fetched once per request. */
export const getIntroductionCategories = cache(async (): Promise<IntroductionCategory[]> => {
  const response = await backendFetch('/association/introduction');
  if (!response.ok) throw new Error(`Cannot load the introduction menu (${response.status})`);
  return ((await response.json()) as ApiResponse<Introduction>).data.categories;
});

/** For the menu, which must not break every page: empty when the backend cannot answer. */
export async function getAboutPages() {
  try {
    const categories = await getIntroductionCategories();
    // Without the content, which the menu does not need in the browser.
    return categories.map(({ name, slug }) => ({ name, slug }));
  } catch (error) {
    console.error(error);
    return [];
  }
}
