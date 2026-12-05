import { mutationOptions, queryOptions } from '@tanstack/react-query';
import type { Locale } from '@/i18n/config';
import { getPopularSearches, quickSearch, recordSearch } from './service';
import type { SearchGroup } from './types';

export const searchQueries = {
  all: ['search'] as const,
  popular: () =>
    queryOptions({
      queryKey: [...searchQueries.all, 'popular'] as const,
      queryFn: ({ signal }) => getPopularSearches(signal),
      staleTime: 5 * 60_000,
      // The dialog has a list of its own to fall back on.
      retry: false
    }),
  quick: (search: string, locale: Locale, group?: SearchGroup) =>
    queryOptions({
      queryKey: [...searchQueries.all, locale, search, group ?? 'all'] as const,
      queryFn: ({ signal }) => quickSearch(search, locale, group, signal),
      staleTime: 60_000
    })
};

export const searchMutations = {
  record: mutationOptions({ mutationFn: recordSearch })
};
