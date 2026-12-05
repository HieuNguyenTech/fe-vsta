'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';

type BreadcrumbItem = {
  title: string;
  link: string;
};

/** URL segments that have a translated name; others, such as ids, are shown as they are. */
const SEGMENT_LABELS: Record<string, Exclude<keyof DashboardDictionary['nav'], 'groups'>> = {
  dashboard: 'dashboard',
  overview: 'overview',
  users: 'users',
  roles: 'roles',
  contacts: 'contacts',
  introduction: 'introduction',
  banners: 'banners',
  logos: 'logos',
  blog: 'blog',
  events: 'events',
  registrations: 'registrations',
  members: 'applications',
  'member-list': 'members',
  categories: 'categories',
  new: 'new'
};

export function useBreadcrumbs() {
  const pathname = usePathname();
  const { t } = useDashboardI18n();

  const breadcrumbs = useMemo<BreadcrumbItem[]>(() => {
    const segments = pathname.split('/').filter(Boolean);
    return segments.map((segment, index) => {
      const label = SEGMENT_LABELS[segment];
      return {
        title: label ? t.nav[label] : segment.charAt(0).toUpperCase() + segment.slice(1),
        link: `/${segments.slice(0, index + 1).join('/')}`
      };
    });
  }, [pathname, t]);

  return breadcrumbs;
}
