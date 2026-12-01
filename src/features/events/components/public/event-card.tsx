import Link from 'next/link';
import { Icons } from '@/components/icons';
import { focusRing } from '@/features/landing/components/primitives';
import type { Dictionary, Locale } from '@/i18n/config';
import { eventsPath } from '@/i18n/routes';
import { cn } from '@/lib/utils';
import type { EventSummary } from '../../api/types';
import { formatDayBadge, formatTimeRange } from '../../utils/format';

/** One event in a list: its date, time, place and the way to its page. */
export function EventCard({
  event,
  locale,
  t
}: {
  event: EventSummary;
  locale: Locale;
  t: Dictionary['eventPage'];
}) {
  const { month, day } = formatDayBadge(event.startAt, locale);
  const place = event.city[locale] || event.venue[locale];

  return (
    <article className='relative flex items-start gap-4 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 transition-colors hover:border-vsta-primary-400'>
      <time
        dateTime={event.startAt}
        className='flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-[6px] bg-vsta-primary-800'
      >
        <span className='text-xs/[1.4] font-semibold tracking-[2px] text-vsta-accent-400'>
          {month}
        </span>
        <span className='text-[26px]/[1.3] font-bold text-vsta-bg-50'>{day}</span>
      </time>
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <h3 className='line-clamp-2 text-base/[1.4] font-bold break-words text-vsta-fg-950'>
          {event.title[locale]}
        </h3>
        <p className='flex flex-wrap gap-x-3 text-[13px]/[1.5] text-vsta-fg-700'>
          <span className='flex items-center gap-1'>
            <Icons.clock aria-hidden className='size-3.5 text-vsta-fg-500' />
            {formatTimeRange(event.startAt, event.endAt, locale)}
          </span>
          {place && (
            <span className='flex items-center gap-1'>
              <Icons.mapPin aria-hidden className='size-3.5 text-vsta-fg-500' />
              {place}
            </span>
          )}
        </p>
        {event.description[locale] && (
          <p className='line-clamp-2 text-sm/[1.6] break-words text-vsta-fg-700'>
            {event.description[locale]}
          </p>
        )}
        {/* The link stretches over the whole card. */}
        <Link
          href={eventsPath(locale, event.slug[locale])}
          aria-label={`${event.registrationOpen ? t.register : t.viewDetail}: ${event.title[locale]}`}
          className={cn(
            'w-fit rounded-[4px] text-sm/[1.4] font-semibold text-vsta-primary-700 after:absolute after:inset-0',
            focusRing
          )}
        >
          {event.registrationOpen ? t.register : t.viewDetail} →
        </Link>
      </div>
    </article>
  );
}
