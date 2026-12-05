import { ApiError, type ApiResponse } from '@/lib/api-client';
import type { Locale } from '@/i18n/config';
import type { QuickSearchGroup, SearchGroup } from './types';

/** The first matches of every group, from this app's own `/api/search`. */
export async function quickSearch(
  search: string,
  locale: Locale,
  group?: SearchGroup,
  signal?: AbortSignal
) {
  const params = new URLSearchParams({ q: search, locale });
  if (group) params.set('type', group);
  const response = await fetch(`/api/search?${params}`, { signal });
  if (!response.ok) throw new ApiError(response.status, `Cannot search (${response.status})`);
  return ((await response.json()) as ApiResponse<QuickSearchGroup[]>).data;
}
