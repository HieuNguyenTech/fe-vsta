import Link from 'next/link';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { MenuPage } from '../constants/navigation';
import { focusRing } from './primitives';

const linkClass = cn(
  'flex flex-col gap-1 rounded-[12px] border border-vsta-bg-300 bg-white px-5 py-4 transition-colors hover:border-vsta-primary-400 hover:bg-vsta-secondary-50',
  focusRing
);
const captionClass = 'flex items-center gap-1 text-xs/[1.4] font-medium text-vsta-fg-600';
const titleClass = 'text-sm/[1.6] font-semibold text-vsta-primary-800';

/** Links to the neighbouring pages of the section, in menu order. */
export function PagePager({
  previous,
  next,
  labels
}: {
  previous?: MenuPage;
  next?: MenuPage;
  labels: { pager: string; previous: string; next: string };
}) {
  if (!previous && !next) return null;

  return (
    <nav aria-label={labels.pager} className='grid gap-3 sm:grid-cols-2'>
      {previous && (
        <Link href={previous.href} rel='prev' className={linkClass}>
          <span className={captionClass}>
            <Icons.chevronLeft aria-hidden className='size-3.5' />
            {labels.previous}
          </span>
          <span className={titleClass}>{previous.label}</span>
        </Link>
      )}
      {next && (
        <Link
          href={next.href}
          rel='next'
          className={cn(linkClass, 'items-end text-right sm:col-start-2')}
        >
          <span className={captionClass}>
            {labels.next}
            <Icons.chevronRight aria-hidden className='size-3.5' />
          </span>
          <span className={titleClass}>{next.label}</span>
        </Link>
      )}
    </nav>
  );
}
