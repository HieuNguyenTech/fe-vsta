import Link from 'next/link';
import { Fragment } from 'react';
import { Icons } from '@/components/icons';
import { ContentPage } from '@/features/landing/components/content-page';
import { buttonStyles, focusRing } from '@/features/landing/components/primitives';
import type { MenuGroup } from '@/features/landing/constants/navigation';
import { interpolate } from '@/i18n/format';
import { eventsPath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { getUpcomingEvents } from '../../server';
import { periodPresets, readDay, vietnamDay } from '../../utils/calendar';
import { EventCalendarSection } from './event-calendar-section';
import { DateFilterInput } from './date-filter-input';
import { EventCard } from './event-card';

const inputClass = cn(
  'h-10 min-w-0 flex-1 rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-50 px-3 text-sm',
  focusRing
);

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** The page the URL asks for. An unusable number falls back to the first page. */
function readPage(searchParams: SearchParams) {
  const page = Number(first(searchParams.page));
  return Number.isSafeInteger(page) && page > 0 && page <= 10000 ? page : 1;
}

function readSearch(searchParams: SearchParams) {
  return first(searchParams.search)?.trim().slice(0, 100) ?? '';
}

/** What narrows the list; every part is empty when unused. */
type Filters = { search: string; from: string; to: string };

const NO_FILTERS: Filters = { search: '', from: '', to: '' };

function readFilters(searchParams: SearchParams): Filters {
  const from = readDay(first(searchParams.from));
  const to = readDay(first(searchParams.to));
  // A period given backwards is read the other way round.
  const backwards = from && to && from > to;
  return {
    search: readSearch(searchParams),
    from: backwards ? to : from,
    to: backwards ? from : to
  };
}

function listHref(path: string, page: number, filters = NO_FILTERS) {
  const query = new URLSearchParams({ view: 'list' });
  for (const [name, value] of Object.entries(filters)) {
    if (value) query.set(name, value);
  }
  if (page > 1) query.set('page', String(page));
  return `${path}?${query}`;
}

async function load(searchParams: SearchParams) {
  const page = readPage(searchParams);
  try {
    const { search, from, to } = readFilters(searchParams);
    const { data, meta } = await getUpcomingEvents({
      page,
      search,
      // Whole days in Vietnam.
      from: from ? `${from}T00:00:00+07:00` : undefined,
      to: to ? `${to}T23:59:59+07:00` : undefined
    });
    return { events: data, page, total: meta.total, totalPages: meta.totalPages };
  } catch (error) {
    // The rest of the page still works without the events.
    console.error(error);
    return null;
  }
}

/** The events as a calendar, or the upcoming ones as a list, as the URL asks. */
export async function EventListPage({
  section,
  searchParams
}: {
  section: MenuGroup;
  searchParams: SearchParams;
}) {
  const [locale, { eventPage: t }] = await Promise.all([getLocale(), getDictionary()]);
  const path = eventsPath(locale);
  const isList = first(searchParams.view) === 'list';
  const list = isList ? await load(searchParams) : null;
  const filters = readFilters(searchParams);
  const { search, from, to } = filters;
  const filtered = Boolean(search || from || to);
  const presets = periodPresets(vietnamDay(new Date().toISOString()));
  const periods = [
    { label: t.filter.upcoming, from: '', to: '' },
    { label: t.filter.thisWeek, ...presets.thisWeek },
    { label: t.filter.thisMonth, ...presets.thisMonth },
    { label: t.filter.nextMonth, ...presets.nextMonth }
  ];
  const views = [
    { label: t.calendar.month, href: path, icon: Icons.calendar, active: !isList },
    { label: t.calendar.list, href: listHref(path, 1), icon: Icons.post, active: isList }
  ];

  return (
    <ContentPage section={section} page={{ label: t.title, href: path }}>
      <nav
        aria-label={t.calendar.viewLabel}
        className='flex w-fit gap-1 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-100 p-1'
      >
        {views.map((view) => (
          <Link
            key={view.href}
            href={view.href}
            aria-current={view.active ? 'page' : undefined}
            className={cn(
              'flex h-8 items-center gap-2 rounded-[6px] px-3 text-sm font-semibold',
              view.active
                ? 'bg-vsta-primary-800 text-vsta-bg-50'
                : 'text-vsta-fg-800 hover:bg-vsta-bg-200',
              focusRing
            )}
          >
            <view.icon aria-hidden className='size-4' />
            {view.label}
          </Link>
        ))}
      </nav>
      {isList && (
        <form
          // Follows the URL when a link changes the filters.
          key={`${search}|${from}|${to}`}
          action={path}
          role='search'
          className='overflow-hidden rounded-[12px] border border-vsta-bg-300 bg-vsta-bg-50'
        >
          <input type='hidden' name='view' value='list' />
          <div className='flex gap-2 p-3'>
            <div className='relative min-w-0 flex-1'>
              <Icons.search
                aria-hidden
                className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-vsta-fg-500'
              />
              <input
                type='search'
                name='search'
                defaultValue={search}
                maxLength={100}
                aria-label={t.search}
                placeholder={t.searchPlaceholder}
                className={cn(inputClass, 'w-full pl-9')}
              />
            </div>
            <button type='submit' className={buttonStyles()}>
              <Icons.search aria-hidden className='size-4 sm:hidden' />
              <span className='max-sm:sr-only'>{t.search}</span>
            </button>
          </div>

          <div className='flex flex-wrap items-center justify-between gap-3 border-t border-vsta-bg-300 bg-vsta-bg-100 p-3'>
            <nav aria-label={t.filter.period} className='flex flex-wrap gap-1.5'>
              {periods.map((period) => {
                const active = period.from === from && period.to === to;
                return (
                  <Link
                    key={period.label}
                    href={listHref(path, 1, { search, from: period.from, to: period.to })}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'flex h-8 items-center rounded-full border px-3 text-[13px] font-semibold transition-colors',
                      active
                        ? 'border-vsta-primary-700 bg-vsta-primary-700 text-white'
                        : 'border-vsta-bg-400 bg-vsta-bg-50 text-vsta-fg-900 hover:bg-vsta-bg-200',
                      focusRing
                    )}
                  >
                    {period.label}
                  </Link>
                );
              })}
            </nav>
            {/* The search button, or Enter, applies the dates too. */}
            <div className='flex items-center gap-2 max-sm:w-full'>
              {(['from', 'to'] as const).map((name, index) => (
                <Fragment key={name}>
                  {index > 0 && (
                    <span aria-hidden className='text-vsta-fg-500'>
                      –
                    </span>
                  )}
                  <DateFilterInput name={name} defaultValue={filters[name]} />
                </Fragment>
              ))}
            </div>
          </div>
        </form>
      )}
      {list && filtered && (
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <p role='status' className='text-sm/[1.6] font-medium text-vsta-fg-800'>
            {interpolate(t.calendar.eventCount, { count: list.total })}
          </p>
          <Link href={listHref(path, 1)} className={cn(buttonStyles({ variant: 'link' }), 'h-8')}>
            <Icons.close aria-hidden className='size-4' />
            {t.filter.clear}
          </Link>
        </div>
      )}
      {!isList ? (
        <EventCalendarSection month={first(searchParams.month)} />
      ) : list ? (
        <div className='flex flex-col gap-4'>
          {list.events.length === 0 ? (
            <Notice>
              {filtered ? t.noResults : t.empty}
              {list.page > 1 && (
                <Link
                  href={listHref(path, 1, filters)}
                  className={buttonStyles({ variant: 'link' })}
                >
                  {t.all}
                </Link>
              )}
            </Notice>
          ) : (
            list.events.map((event) => (
              <EventCard key={event.id} event={event} locale={locale} t={t} />
            ))
          )}

          {list.events.length > 0 && list.totalPages > 1 && (
            <nav
              aria-label={t.pagination}
              className='flex flex-wrap items-center justify-center gap-4'
            >
              {list.page > 1 && (
                <Link
                  href={listHref(path, list.page - 1, filters)}
                  rel='prev'
                  className={buttonStyles({ variant: 'link' })}
                >
                  <Icons.chevronLeft aria-hidden className='size-4' />
                  {t.previous}
                </Link>
              )}
              <span className='text-sm/[1.6] text-vsta-fg-700'>
                {interpolate(t.pageOf, { page: list.page, total: list.totalPages })}
              </span>
              {list.page < list.totalPages && (
                <Link
                  href={listHref(path, list.page + 1, filters)}
                  rel='next'
                  className={buttonStyles({ variant: 'link' })}
                >
                  {t.next}
                  <Icons.chevronRight aria-hidden className='size-4' />
                </Link>
              )}
            </nav>
          )}
        </div>
      ) : (
        <Notice>{t.unavailable}</Notice>
      )}
    </ContentPage>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className='flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-[12px] border border-dashed border-vsta-bg-400 bg-vsta-bg-100 p-8 text-center text-[15px]/[1.6] text-vsta-fg-700'>
      <Icons.calendar aria-hidden stroke={1.25} className='size-10 text-vsta-primary-400' />
      {children}
    </div>
  );
}
