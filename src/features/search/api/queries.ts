import { queryOptions } from '@tanstack/react-query';
import type { Locale } from '@/i18n/config';
import { quickSearch } from './service';
import type { SearchGroup } from './types';

export const searchQueries = {
  all: ['search'] as const,
  quick: (search: string, locale: Locale, group?: SearchGroup) =>
    queryOptions({
      queryKey: [...searchQueries.all, locale, search, group ?? 'all'] as const,
      queryFn: ({ signal }) => quickSearch(search, locale, group, signal),
      staleTime: 60_000
    })
};
