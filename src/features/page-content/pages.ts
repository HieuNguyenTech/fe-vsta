import type { RouteId, SectionId } from '@/i18n/routes';

/**
 * Pages with a fixed address in `i18n/routes` whose content is written in the dashboard.
 * Their key is the route id, which the backend must accept as well.
 */
export const CONTENT_PAGES = ['members.benefits'] as const satisfies readonly RouteId[];

export type ContentPageKey = (typeof CONTENT_PAGES)[number];

export function getContentPageKey(section?: SectionId, pageId?: string) {
  return CONTENT_PAGES.find((key) => key === `${section}.${pageId}`);
}
