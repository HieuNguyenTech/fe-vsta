import { useState } from 'react';
import type { TablePaginationProps } from '@/components/data-table/table-pagination';

/**
 * Pages of a list held whole in the browser, ready for `TablePagination`. Deleting the last
 * row of the last page moves back to the new last page.
 */
export function useClientPagination<T>(items: readonly T[], initialPageSize = 10) {
  const [requestedPage, setRequestedPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const pagination: Omit<TablePaginationProps, 'summary' | 'label'> = {
    page,
    totalPages,
    totalItems: items.length,
    pageSize,
    onPageChange: setRequestedPage,
    onPageSizeChange: (size) => {
      setPageSize(size);
      setRequestedPage(1);
    }
  };

  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    pagination,
    resetPage: () => setRequestedPage(1)
  };
}
