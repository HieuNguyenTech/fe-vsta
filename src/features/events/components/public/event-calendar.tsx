'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { buttonStyles, focusRing } from '@/features/landing/components/primitives';
import { LOCALE_TAGS, type Dictionary, type Locale } from '@/i18n/config';
import { interpolate } from '@/i18n/format';
import { cn } from '@/lib/utils';
import { eventDays, monthGrid, shiftMonth } from '../../utils/calendar';
import { formatEventPeriod, toVietnamInput } from '../../utils/format';
import { googleCalendarUrl } from '../../utils/google-calendar';

export type CalendarEvent = {
  id: string;
  href: string;
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  location: string;
  registrationOpen: boolean;
};

/** Events shown in one day of the grid before the rest are counted. */
const PER_DAY = 3;

const navClass = cn(
  'inline-flex h-9 items-center justify-center rounded-[6px] border border-vsta-bg-400 bg-vsta-bg-50 text-sm font-semibold text-vsta-fg-900 hover:bg-vsta-bg-200',
  focusRing
);

/** A month of events as a grid, with the list of the month, or of the chosen day, below. */
export function EventCalendar({
  month,
  today,
  events,
  locale,
  path,
  t
}: {
  month: string;
  today: string;
  events: CalendarEvent[];
  locale: Locale;
  path: string;
  t: Dictionary['eventPage'];
}) {
  const text = t.calendar;
  const [selected, setSelected] = useState<string | null>(null);
  const [opened, setOpened] = useState<CalendarEvent | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const format = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(LOCALE_TAGS[locale], { ...options, timeZone: 'UTC' }).format(
      new Date(`${day}T00:00:00Z`)
    );
  const fullDate = (day: string) =>
    format(day, { day: '2-digit', month: '2-digit', year: 'numeric' });

  const days = monthGrid(month);
  const ranged = events.map((event) => ({ event, ...eventDays(event.startAt, event.endAt) }));
  const on = (day: string) =>
    ranged.filter((item) => item.first <= day && day <= item.last).map((item) => item.event);
  const listed = selected
    ? on(selected)
    : ranged
        .filter((item) => item.first.slice(0, 7) <= month && month <= item.last.slice(0, 7))
        .map((item) => item.event);

  const open = (event: CalendarEvent) => {
    setOpened(event);
    setDialogOpen(true);
  };
  const monthHref = (value: string) => `${path}?month=${value}`;

  return (
    <div className='flex flex-col gap-6'>
      <div className='overflow-hidden rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50'>
        <div className='flex flex-wrap items-center justify-between gap-3 border-b border-vsta-bg-300 p-3'>
          <h2 className='text-lg/[1.4] font-bold text-vsta-fg-950 first-letter:uppercase'>
            {format(`${month}-01`, { month: 'long', year: 'numeric' })}
          </h2>
          <div className='flex items-center gap-2'>
            <Link href={path} scroll={false} className={cn(navClass, 'px-3')}>
              {text.today}
            </Link>
            <Link
              href={monthHref(shiftMonth(month, -1))}
              scroll={false}
              aria-label={text.previousMonth}
              className={cn(navClass, 'w-9')}
            >
              <Icons.chevronLeft aria-hidden className='size-4' />
            </Link>
            <Link
              href={monthHref(shiftMonth(month, 1))}
              scroll={false}
              aria-label={text.nextMonth}
              className={cn(navClass, 'w-9')}
            >
              <Icons.chevronRight aria-hidden className='size-4' />
            </Link>
          </div>
        </div>

        <div
          aria-hidden
          className='grid grid-cols-7 border-b border-vsta-bg-300 bg-vsta-bg-100 text-center text-xs/[1.4] font-semibold text-vsta-fg-700'
        >
          {days.slice(0, 7).map((day) => (
            <span key={day} className='py-2'>
              {format(day, { weekday: 'short' })}
            </span>
          ))}
        </div>

        {/* The gap over a darker background draws the lines between the days. */}
        <ol className='grid grid-cols-7 gap-px bg-vsta-bg-300'>
          {days.map((day) => {
            const items = on(day);
            const outside = day.slice(0, 7) !== month;
            return (
              <li
                key={day}
                className={cn(
                  'relative flex min-h-14 min-w-0 flex-col gap-1 p-1 md:min-h-28',
                  outside ? 'bg-vsta-bg-100' : 'bg-vsta-bg-50',
                  selected === day && 'bg-vsta-primary-100'
                )}
              >
                {/* On small screens the button covers the whole day, whose events are dots. */}
                <button
                  type='button'
                  onClick={() => setSelected(selected === day ? null : day)}
                  aria-pressed={selected === day}
                  aria-current={day === today ? 'date' : undefined}
                  aria-label={`${fullDate(day)}, ${interpolate(text.eventCount, { count: items.length })}`}
                  className={cn(
                    'flex size-7 cursor-pointer items-center justify-center self-center rounded-full text-[13px] font-semibold max-md:after:absolute max-md:after:inset-0 md:self-start',
                    outside ? 'text-vsta-fg-400' : 'text-vsta-fg-900',
                    day === today ? 'bg-vsta-primary-800 text-vsta-bg-50' : 'hover:bg-vsta-bg-300',
                    focusRing
                  )}
                >
                  {Number(day.slice(8))}
                </button>
                {items.length > 0 && (
                  <span aria-hidden className='flex justify-center gap-0.5 md:hidden'>
                    {items.slice(0, PER_DAY).map((event) => (
                      <span key={event.id} className='size-1.5 rounded-full bg-vsta-primary-500' />
                    ))}
                  </span>
                )}
                <div className='flex min-w-0 flex-col gap-1 max-md:hidden'>
                  {items.slice(0, PER_DAY).map((event) => (
                    <button
                      key={event.id}
                      type='button'
                      onClick={() => open(event)}
                      title={event.title}
                      className={cn(
                        'cursor-pointer truncate rounded-[4px] bg-vsta-primary-800 px-1.5 py-0.5 text-left text-xs/[1.5] text-vsta-bg-50 hover:bg-vsta-primary-600',
                        focusRing
                      )}
                    >
                      {eventDays(event.startAt, event.endAt).first === day && (
                        <span className='mr-1 font-semibold tabular-nums'>
                          {toVietnamInput(event.startAt).slice(11)}
                        </span>
                      )}
                      {event.title}
                    </button>
                  ))}
                  {items.length > PER_DAY && (
                    <button
                      type='button'
                      onClick={() => setSelected(day)}
                      className={cn(
                        'cursor-pointer rounded-[4px] px-1.5 text-left text-xs/[1.5] font-semibold text-vsta-primary-700 hover:underline',
                        focusRing
                      )}
                    >
                      {interpolate(text.more, { count: items.length - PER_DAY })}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <section aria-live='polite' className='flex flex-col gap-3'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <h3 className='text-base/[1.4] font-bold text-vsta-fg-950'>
            {selected
              ? interpolate(text.dayEvents, { date: fullDate(selected) })
              : text.monthEvents}
          </h3>
          {selected && (
            <button
              type='button'
              onClick={() => setSelected(null)}
              className={buttonStyles({ variant: 'link' })}
            >
              {text.showMonth}
            </button>
          )}
        </div>
        {listed.length === 0 ? (
          <p className='rounded-[8px] border border-dashed border-vsta-bg-400 bg-vsta-bg-100 p-6 text-center text-[15px]/[1.6] text-vsta-fg-700'>
            {selected ? text.noDayEvents : text.noMonthEvents}
          </p>
        ) : (
          <ul className='flex flex-col gap-2'>
            {listed.map((event) => (
              <li key={event.id}>
                <button
                  type='button'
                  onClick={() => open(event)}
                  aria-label={`${event.title}, ${formatEventPeriod(event.startAt, event.endAt, locale)}`}
                  className={cn(
                    'flex w-full cursor-pointer items-start gap-3 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-3 text-left hover:border-vsta-primary-400',
                    focusRing
                  )}
                >
                  <span
                    aria-hidden
                    className='mt-1.5 size-2.5 shrink-0 rounded-full bg-vsta-primary-500'
                  />
                  <span className='flex min-w-0 flex-col gap-0.5'>
                    <span className='text-sm/[1.5] font-bold break-words text-vsta-fg-950'>
                      {event.title}
                    </span>
                    <span className='text-[13px]/[1.5] break-words text-vsta-fg-700'>
                      {[formatEventPeriod(event.startAt, event.endAt, locale), event.location]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        {/* The event is kept while the dialog closes, so its content does not vanish first. */}
        {opened && (
          <DialogContent
            showCloseButton={false}
            className='max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto bg-vsta-bg-50 p-5 text-vsta-fg-900 sm:max-w-md'
          >
            <div className='flex items-start justify-between gap-3'>
              <DialogTitle className='text-lg/[1.4] font-bold break-words text-vsta-fg-950'>
                {opened.title}
              </DialogTitle>
              <button
                type='button'
                onClick={() => setDialogOpen(false)}
                aria-label={text.close}
                className={cn(navClass, 'size-8 h-8 shrink-0')}
              >
                <Icons.close aria-hidden className='size-4' />
              </button>
            </div>
            <ul className='flex flex-col gap-2 text-sm/[1.6]'>
              <li className='flex gap-2'>
                <Icons.clock aria-hidden className='mt-1 size-4 shrink-0 text-vsta-fg-500' />
                {formatEventPeriod(opened.startAt, opened.endAt, locale)}
              </li>
              {opened.location && (
                <li className='flex gap-2'>
                  <Icons.mapPin aria-hidden className='mt-1 size-4 shrink-0 text-vsta-fg-500' />
                  <span className='min-w-0 break-words'>{opened.location}</span>
                </li>
              )}
            </ul>
            {opened.description && (
              <p className='text-sm/[1.6] break-words text-vsta-fg-700'>{opened.description}</p>
            )}
            <div className='flex flex-col gap-2'>
              <Link href={opened.href} className={buttonStyles()}>
                {opened.registrationOpen ? t.register : t.viewDetail}
              </Link>
              <a
                // The dialog only opens in the browser, where the address of the site is known.
                href={googleCalendarUrl({
                  ...opened,
                  details: [opened.description, new URL(opened.href, window.location.origin).href]
                    .filter(Boolean)
                    .join('\n\n')
                })}
                target='_blank'
                rel='noopener noreferrer'
                className={cn(navClass, 'h-10 gap-2 px-4')}
              >
                <Icons.calendar aria-hidden className='size-4' />
                {t.addToGoogle}
              </a>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
