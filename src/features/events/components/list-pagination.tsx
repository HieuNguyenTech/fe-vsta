'use client';

import { useId } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';

/**
 * Page controls of a list that is not a `DataTable`, such as one with nested
 * tables. The state is the caller's, so several lists can be paged on one screen.
 */
export function ListPagination({
  label,
  total,
  page,
  totalPages,
  pageSize,
  pageSizeOptions,
  onPageChange,
  onPageSizeChange
}: {
  /** Names these controls for screen readers. */
  label: string;
  /** Shown beside the controls, such as "12 events". */
  total: string;
  page: number;
  totalPages: number;
  pageSize: number;
  pageSizeOptions: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}) {
  const { t } = useDashboardI18n();
  const pageSizeLabelId = useId();
  // An empty list still has one page to show.
  const pageCount = Math.max(totalPages, 1);

  return (
    <nav aria-label={label} className='flex flex-wrap items-center justify-between gap-2 p-1'>
      <span role='status' className='text-muted-foreground text-sm'>
        {total}
      </span>
      <div className='flex flex-wrap items-center gap-2 sm:gap-6'>
        <div className='flex items-center gap-2'>
          <span id={pageSizeLabelId} className='text-sm font-medium whitespace-nowrap'>
            {t.table.rowsPerPage}
          </span>
          <Select
            value={`${pageSize}`}
            onValueChange={(value) => {
              if (value != null) onPageSizeChange(Number(value));
            }}
          >
            <SelectTrigger
              aria-labelledby={pageSizeLabelId}
              className='h-8 w-18 [&[data-size]]:h-8'
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent side='top'>
              <SelectGroup>
                {pageSizeOptions.map((option) => (
                  <SelectItem key={option} value={`${option}`}>
                    {option}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <span className='text-sm font-medium whitespace-nowrap'>
          {interpolate(t.table.page, { page, total: pageCount })}
        </span>
        <div className='flex items-center gap-1'>
          <Button
            aria-label={t.table.firstPage}
            variant='outline'
            size='icon'
            className='size-8'
            disabled={page <= 1}
            onClick={() => onPageChange(1)}
          >
            <Icons.chevronsLeft />
          </Button>
          <Button
            aria-label={t.table.previousPage}
            variant='outline'
            size='icon'
            className='size-8'
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <Icons.chevronLeft />
          </Button>
          <Button
            aria-label={t.table.nextPage}
            variant='outline'
            size='icon'
            className='size-8'
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            <Icons.chevronRight />
          </Button>
          <Button
            aria-label={t.table.lastPage}
            variant='outline'
            size='icon'
            className='size-8'
            disabled={page >= pageCount}
            onClick={() => onPageChange(pageCount)}
          >
            <Icons.chevronsRight />
          </Button>
        </div>
      </div>
    </nav>
  );
}
