import Link from 'next/link';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { MenuPage } from '../constants/navigation';
import { Eyebrow, focusRing } from './primitives';

type SectionNavProps = { title: string; items: MenuPage[]; current: MenuPage };

const labelClass = 'text-xs/[1.4] font-semibold tracking-[2px] text-vsta-primary-700 uppercase';

/** The pages of a section: a sticky sidebar on desktop, a dropdown above the content below it. */
export function SectionNav({
  title,
  items,
  current,
  className
}: SectionNavProps & { className?: string }) {
  return (
    <aside className={cn('lg:sticky lg:top-6', className)}>
      <nav aria-label={title} className='flex flex-col gap-2 max-lg:hidden'>
        <Eyebrow barClassName='hidden'>{title}</Eyebrow>
        <SectionLinks items={items} current={current} />
      </nav>

      {/* The key closes the dropdown again after moving to another page. */}
      <details
        key={current.href}
        className='group overflow-hidden rounded-[8px] border border-vsta-bg-300 bg-white lg:hidden'
      >
        <summary
          className={cn(
            'flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden',
            focusRing,
            'focus-visible:ring-inset'
          )}
        >
          <span className='flex min-w-0 flex-col'>
            <span className={labelClass}>{title}</span>
            <span className='text-sm/[1.6] font-semibold text-vsta-fg-950'>{current.label}</span>
          </span>
          <Icons.chevronDown
            aria-hidden
            className='size-5 shrink-0 text-vsta-fg-600 transition-transform group-open:rotate-180'
          />
        </summary>
        <nav aria-label={title} className='border-t border-vsta-bg-200 px-4'>
          <SectionLinks items={items} current={current} />
        </nav>
      </details>
    </aside>
  );
}

function SectionLinks({ items, current }: Omit<SectionNavProps, 'title'>) {
  return (
    <ul className='divide-y divide-vsta-bg-300 lg:border-b lg:border-vsta-bg-300'>
      {items.map((item) => (
        <li key={item.href} className='py-1'>
          <Link
            href={item.href}
            aria-current={item.href === current.href ? 'page' : undefined}
            className={cn(
              'block border-l-[3px] border-transparent py-1.5 text-sm/[1.6] text-vsta-fg-900 transition-colors hover:text-vsta-primary-600 aria-[current=page]:border-vsta-primary-500 aria-[current=page]:pl-2 aria-[current=page]:font-semibold aria-[current=page]:text-vsta-primary-800',
              focusRing
            )}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
