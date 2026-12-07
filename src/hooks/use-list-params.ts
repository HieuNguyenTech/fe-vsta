'use client';

import { useEffect } from 'react';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import type { TablePaginationProps } from '@/components/data-table/table-pagination';
import { useDebounce } from '@/hooks/use-debounce';
import type { PaginatedResponse } from '@/lib/api-client';

/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;

/**
 * Page, page size and search of a list paged by the backend, kept in the address as `page`,
 * `perPage` and `search`. Gives the query to send and the props of `TablePagination`.
 */
export function useListParams(defaultPageSize = 10) {
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(defaultPageSize),
    search: parseAsString.withDefault('')
  });
  const page = Math.max(params.page, 1);
  const limit = Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE);
  const search = useDebounce(params.search, 300).trim();

  return {
    query: { page, limit, search: search || undefined },
    /** The text in the search box, before the debounce. */
    searchText: params.search,
    /** Another search has other pages: it starts from the first one. */
    setSearch: (value: string) => void setParams({ search: value || null, page: null }),
    /** Any other filter change also starts from the first page. */
    resetPage: () => void setParams({ page: null }),
    pagination: (
      meta: PaginatedResponse<unknown>['meta'] | undefined
    ): Omit<TablePaginationProps, 'summary' | 'label'> => ({
      page,
      pageSize: limit,
      totalPages: meta?.totalPages ?? 1,
      totalItems: meta?.total,
      onPageChange: (next) => void setParams({ page: next }),
      onPageSizeChange: (size) => void setParams({ perPage: size, page: null })
    }),
    setPage: (next: number) => void setParams({ page: next })
  };
}

/** A deletion, or an old address, can leave the page past the last one: go back to the last. */
export function useClampPage(
  page: number,
  totalPages: number | undefined,
  isPlaceholderData: boolean,
  setPage: (page: number) => void
) {
  const isPastEnd = !isPlaceholderData && !!totalPages && page > totalPages;
  useEffect(() => {
    if (isPastEnd && totalPages) setPage(totalPages);
  }, [isPastEnd, totalPages, setPage]);
}
