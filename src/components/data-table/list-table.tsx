'use client';

import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { cn } from '@/lib/utils';

export interface ListTableColumn {
  header: ReactNode;
  className?: string;
}

interface ListTableProps {
  /** Hidden columns are left out with `false`. */
  columns: (ListTableColumn | false | null | undefined)[];
  /** The rows: `TableRow`s, often one component per row that holds its own state. */
  children?: ReactNode;
  isLoading?: boolean;
  error?: Error | null;
  isEmpty?: boolean;
  emptyText?: ReactNode;
  /** Search and filters above the table. */
  toolbar?: ReactNode;
  /** A `TablePagination` below the table. */
  pagination?: ReactNode;
  'aria-label'?: string;
  className?: string;
  tableClassName?: string;
}

/**
 * The shared frame of the dashboard tables whose rows are not a `DataTable`: toolbar,
 * header, loading, error and empty states, and pagination look the same everywhere.
 */
export function ListTable({
  columns,
  children,
  isLoading,
  error,
  isEmpty,
  emptyText,
  toolbar,
  pagination,
  'aria-label': ariaLabel,
  className,
  tableClassName
}: ListTableProps) {
  const { t } = useDashboardI18n();
  const shown = columns.filter((column): column is ListTableColumn => !!column);

  return (
    <div data-slot='list-table' className={cn('flex flex-col gap-4', className)}>
      {toolbar && <div className='flex flex-wrap items-center gap-2'>{toolbar}</div>}
      {error ? (
        <p role='alert' className='text-destructive text-sm'>
          {error.message}
        </p>
      ) : isLoading ? (
        <Skeleton className='h-64 w-full' />
      ) : (
        <>
          <div className={cn('bg-background overflow-x-auto rounded-lg border', tableClassName)}>
            <Table aria-label={ariaLabel}>
              <TableHeader className='bg-muted'>
                <TableRow>
                  {shown.map((column, index) => (
                    <TableHead key={index} className={column.className}>
                      {column.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isEmpty ? (
                  <TableRow>
                    <TableCell
                      colSpan={shown.length || 1}
                      className='text-muted-foreground h-24 text-center'
                    >
                      {emptyText ?? t.table.noRows}
                    </TableCell>
                  </TableRow>
                ) : (
                  children
                )}
              </TableBody>
            </Table>
          </div>
          {pagination}
        </>
      )}
    </div>
  );
}
