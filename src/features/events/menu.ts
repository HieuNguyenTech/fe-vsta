import type { BackendPage } from '@/features/landing/constants/navigation';
import { EVENTS_PAGE_SLUG } from '@/i18n/routes';

const EVENTS_MENU_PAGE: BackendPage = {
  name: { vi: 'Lịch sự kiện', en: 'Events' },
  slug: EVENTS_PAGE_SLUG
};

/** The pages of the news section: the blog categories, then the events. */
export function withEventsPage(categories: BackendPage[]) {
  return [...categories, EVENTS_MENU_PAGE];
}
