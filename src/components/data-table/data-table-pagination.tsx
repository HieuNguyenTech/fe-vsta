'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import type { ReactTable, RowData } from '@tanstack/react-table';

import type { DataTableFeatures } from '@/lib/data-table-features';

import { getVisibleSelectedRows } from '@/lib/data-table-utils';
import { DEFAULT_PAGE_SIZES, TablePagination } from '@/components/data-table/table-pagination';

interface DataTablePaginationProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  pageSizeOptions?: number[];
  totalItems?: number;
  className?: string;
}

/** `TablePagination` driven by a TanStack table: the same pager as every other list. */
export function DataTablePagination<TData extends RowData>({
  table,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  totalItems,
  className
}: DataTablePaginationProps<TData>) {
  const { t } = useDashboardI18n();

  return (
    <table.Subscribe
      selector={(state) => ({
        pageIndex: state.pagination.pageIndex,
        pageSize: state.pagination.pageSize,
        selectedRowCount: table.getSelectedRowIds().length,
        visibleSelectedRowCount: getVisibleSelectedRows(table).length
      })}
    >
      {({ pageIndex, pageSize, selectedRowCount, visibleSelectedRowCount }) => (
        <TablePagination
          className={className}
          page={pageIndex + 1}
          totalPages={table.getPageCount()}
          pageSize={pageSize}
          pageSizeOptions={pageSizeOptions}
          totalItems={totalItems}
          onPageChange={(page) => table.setPageIndex(page - 1)}
          onPageSizeChange={(size) => table.setPageSize(size)}
          summary={
            selectedRowCount > 0
              ? interpolate(t.table.selectedRows, { count: selectedRowCount }) +
                (selectedRowCount > visibleSelectedRowCount
                  ? interpolate(t.table.hiddenRows, {
                      count: selectedRowCount - visibleSelectedRowCount
                    })
                  : '')
              : null
          }
        />
      )}
    </table.Subscribe>
  );
}
