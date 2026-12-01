// Server only: the menu pages that are managed in the dashboard.
import { getNewsPages } from '@/features/blog/server';
import { withEventsPage } from '@/features/events/menu';
import { getAboutPages } from '@/features/introduction/server';
import type { MenuPages } from './constants/navigation';

export async function getMenuPages(): Promise<MenuPages> {
  const [about, news] = await Promise.all([getAboutPages(), getNewsPages()]);
  return { about, news: withEventsPage(news) };
}
