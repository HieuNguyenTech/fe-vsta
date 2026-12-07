'use client';

import { useId, type ReactNode } from 'react';
import { Icons } from '@/components/icons';
import { pageWindow } from '@/components/pager/pager';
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
import { cn } from '@/lib/utils';

export const DEFAULT_PAGE_SIZES = [10, 20, 30, 40, 50];

export interface TablePaginationProps {
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
  /** All rows over every page: shows "1 đến 50 hàng trong tổng số 234". */
  totalItems?: number;
  /** Extra text after the range, such as the selected rows. */
  summary?: ReactNode;
  /** Names these controls for screen readers. */
  label?: string;
  className?: string;
}

/** The one pager of every dashboard table: page size and range on the left, pages on the right. */
export function TablePagination({
  page,
  totalPages,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  totalItems,
  summary,
  label,
  className
}: TablePaginationProps) {
  const { t } = useDashboardI18n();
  const pageSizeLabelId = useId();
  // An empty list still has one page to show.
  const pageCount = Math.max(totalPages, 1);
  const options = pageSizeOptions.includes(pageSize)
    ? pageSizeOptions
    : [...pageSizeOptions, pageSize].toSorted((a, b) => a - b);
  const from = totalItems ? (page - 1) * pageSize + 1 : 0;
  const to = totalItems ? Math.min(page * pageSize, totalItems) : 0;

  return (
    <nav
      aria-label={label}
      data-slot='table-pagination'
      className={cn('flex w-full flex-wrap items-center justify-between gap-3 p-1', className)}
    >
      <div className='flex flex-wrap items-center gap-3 text-sm'>
        <span id={pageSizeLabelId} className='text-muted-foreground whitespace-nowrap'>
          {t.table.rowsPerPage}
        </span>
        <Select
          value={`${pageSize}`}
          onValueChange={(value) => {
            if (value != null) onPageSizeChange(Number(value));
          }}
        >
          <SelectTrigger aria-labelledby={pageSizeLabelId} className='h-9 w-20 [&[data-size]]:h-9'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent side='top'>
            <SelectGroup>
              {options.map((option) => (
                <SelectItem key={option} value={`${option}`}>
                  {option}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        {(totalItems !== undefined || summary) && (
          <span role='status' className='text-muted-foreground whitespace-nowrap'>
            {totalItems !== undefined &&
              interpolate(t.table.rowRange, { from, to, total: totalItems })}
            {totalItems !== undefined && summary ? ' · ' : null}
            {summary}
          </span>
        )}
      </div>
      <ul className='flex items-center gap-1 text-sm'>
        <li>
          <Button
            variant='ghost'
            size='sm'
            className='text-muted-foreground gap-1 px-2'
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <Icons.chevronLeft aria-hidden className='size-4 text-orange-500 rtl:rotate-180' />
            {t.table.previous}
          </Button>
        </li>
        {pageWindow(page, pageCount).map((item, index) => (
          <li key={item ?? `gap-${index}`}>
            {item === null ? (
              <span
                aria-hidden
                className='text-muted-foreground inline-flex size-9 items-center justify-center'
              >
                …
              </span>
            ) : (
              <Button
                variant={item === page ? 'outline' : 'ghost'}
                size='icon'
                className={cn('size-9 font-medium', item === page && 'shadow-xs')}
                aria-label={interpolate(t.table.goToPage, { page: item })}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => item !== page && onPageChange(item)}
              >
                {item}
              </Button>
            )}
          </li>
        ))}
        <li>
          <Button
            variant='ghost'
            size='sm'
            className='gap-1 px-2 font-medium'
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            {t.table.next}
            <Icons.chevronRight aria-hidden className='size-4 text-orange-500 rtl:rotate-180' />
          </Button>
        </li>
      </ul>
    </nav>
  );
}
