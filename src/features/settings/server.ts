// Server only: the settings the public website shows.
import { cache } from 'react';
import { backendFetch } from '@/features/auth/server/backend';
import { getDictionary, getLocale } from '@/i18n/server';
import type { ApiResponse } from '@/lib/api-client';
import type { PublicSettings } from './api/types';
import { resolveSiteInfo } from './site-info';

/** Empty when the backend cannot answer, so that no page breaks: the defaults are shown. */
async function getPublicSettings(): Promise<PublicSettings> {
  try {
    const response = await backendFetch('/settings/public');
    if (!response.ok) throw new Error(`Cannot load the settings (${response.status})`);
    return ((await response.json()) as ApiResponse<PublicSettings>).data;
  } catch (error) {
    console.error(error);
    return { contact: {}, site: {} };
  }
}

/** Fetched once per request. */
export const getSiteInfo = cache(async () => {
  const [settings, locale, dictionary] = await Promise.all([
    getPublicSettings(),
    getLocale(),
    getDictionary()
  ]);
  return resolveSiteInfo(settings, locale, dictionary);
});
