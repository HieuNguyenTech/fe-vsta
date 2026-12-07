import Link from 'next/link';
import { Icons } from '@/components/icons';
import { focusRing } from '@/features/landing/components/primitives';
import { interpolate } from '@/i18n/format';
import { cn } from '@/lib/utils';
import { PageSizeSelect } from './page-size-select';

export type PagerLabels = {
  /** Name of the navigation landmark. */
  pagination: string;
  pageSize: string;
  /** `{n} / page`. */
  perPage: string;
  /** `{from}–{to} of {total}`. */
  range: string;
  previous: string;
  next: string;
  /** `Page {page}/{total}`. */
  pageOf: string;
};

type PagerProps = {
  page: number;
  limit: number;
  total: number;
  /** Items on the current page. */
  count: number;
  sizes: readonly number[];
  labels: PagerLabels;
} & (
  | {
      /** Server-rendered list: every page and size is an address. */
      pageHref: (page: number) => string;
      sizeHref: (size: number) => string;
      onPageChange?: never;
      onSizeChange?: never;
    }
  | {
      /** List kept in the browser. */
      onPageChange: (page: number) => void;
      onSizeChange: (size: number) => void;
      pageHref?: never;
      sizeHref?: never;
    }
);

/** The first, the last and the pages around the current one; `null` is a gap. */
export function pageWindow(page: number, totalPages: number) {
  return Array.from({ length: totalPages }, (_, index) => index + 1)
    .filter(
      (item) =>
        item === 1 || item === totalPages || Math.abs(item - page) <= 1 || (page <= 2 && item <= 3)
    )
    .flatMap((item, index, all) => (index && item - all[index - 1] > 1 ? [null, item] : [item]));
}

/** Page size, range and page buttons: the one pager of every list of the website and dashboard. */
export function Pager({
  page,
  limit,
  total,
  count,
  sizes,
  labels,
  pageHref,
  sizeHref,
  onPageChange,
  onSizeChange
}: PagerProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const from = (page - 1) * limit + 1;
  const target = (value: number) => ({
    href: pageHref?.(value),
    onSelect: onPageChange && (() => onPageChange(value))
  });

  return (
    <nav
      className='flex flex-wrap items-center justify-between gap-4 pt-2'
      aria-label={labels.pagination}
    >
      <div className='flex flex-wrap items-center gap-3 text-[13px] text-vsta-fg-800'>
        <span>{labels.pageSize}</span>
        <PageSizeSelect
          label={labels.pageSize}
          value={limit}
          onChange={onSizeChange}
          options={sizes.map((size) => ({
            value: size,
            label: interpolate(labels.perPage, { n: size }),
            href: sizeHref?.(size)
          }))}
        />
        <span>{interpolate(labels.range, { from, to: from + count - 1, total })}</span>
      </div>
      <ul className='flex items-center gap-1 text-[13px]'>
        <li>
          <PageLink wide {...(page > 1 ? target(page - 1) : {})} label={labels.previous}>
            <Icons.chevronLeft aria-hidden className='size-4 text-orange-500' />
            {labels.previous}
          </PageLink>
        </li>
        {pageWindow(page, totalPages).map((item, index) => (
          <li key={item ?? `gap-${index}`}>
            {item === null ? (
              <span
                aria-hidden
                className='inline-flex size-9 items-center justify-center text-vsta-fg-700'
              >
                …
              </span>
            ) : (
              <PageLink
                {...target(item)}
                current={item === page}
                label={interpolate(labels.pageOf, { page: item, total: totalPages })}
              >
                {item}
              </PageLink>
            )}
          </li>
        ))}
        <li>
          <PageLink wide {...(page < totalPages ? target(page + 1) : {})} label={labels.next}>
            {labels.next}
            <Icons.chevronRight aria-hidden className='size-4 text-orange-500' />
          </PageLink>
        </li>
      </ul>
    </nav>
  );
}

/** A button of the pager: a link, a button, or (with neither) disabled. */
function PageLink({
  href,
  onSelect,
  current,
  wide,
  label,
  children
}: {
  href?: string;
  onSelect?: () => void;
  current?: boolean;
  /** Previous and next: a word beside the arrow. */
  wide?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  const enabled = !!(href || onSelect);
  const className = cn(
    'inline-flex h-9 items-center justify-center gap-1 rounded-[6px] border text-[13px] font-medium',
    wide ? 'px-2' : 'w-9',
    current
      ? 'border-vsta-bg-300 bg-white text-vsta-fg-950 shadow-xs'
      : 'border-transparent text-vsta-fg-800',
    enabled && !current && 'hover:bg-vsta-bg-200',
    !enabled && 'cursor-not-allowed opacity-50',
    focusRing
  );
  if (href) {
    return (
      <Link
        href={href}
        aria-label={label}
        aria-current={current ? 'page' : undefined}
        className={className}
      >
        {children}
      </Link>
    );
  }
  if (onSelect) {
    return (
      <button
        type='button'
        onClick={onSelect}
        aria-label={label}
        aria-current={current ? 'page' : undefined}
        className={className}
      >
        {children}
      </button>
    );
  }
  return (
    <span aria-disabled aria-label={label} className={className}>
      {children}
    </span>
  );
}
