import Link from 'next/link';
import { Icons } from '@/components/icons';
import { ContentPage } from '@/features/landing/components/content-page';
import { buttonStyles } from '@/features/landing/components/primitives';
import type { MenuGroup } from '@/features/landing/constants/navigation';
import { interpolate } from '@/i18n/format';
import { eventsPath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { getUpcomingEvents } from '../../server';
import { EventCard } from './event-card';

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** The page the URL asks for. An unusable number falls back to the first page. */
function readPage(searchParams: SearchParams) {
  const page = Number(first(searchParams.page));
  return Number.isSafeInteger(page) && page > 0 && page <= 10000 ? page : 1;
}

function listHref(path: string, page: number) {
  return page > 1 ? `${path}?page=${page}` : path;
}

async function load(searchParams: SearchParams) {
  const page = readPage(searchParams);
  try {
    const { data, meta } = await getUpcomingEvents({ page });
    return { events: data, page, totalPages: meta.totalPages };
  } catch (error) {
    // The rest of the page still works without the events.
    console.error(error);
    return null;
  }
}

/** The upcoming events, with the page held in the URL. */
export async function EventListPage({
  section,
  searchParams
}: {
  section: MenuGroup;
  searchParams: SearchParams;
}) {
  const [locale, { eventPage: t }] = await Promise.all([getLocale(), getDictionary()]);
  const path = eventsPath(locale);
  const list = await load(searchParams);

  return (
    <ContentPage section={section} page={{ label: t.title, href: path }}>
      {list ? (
        <div className='flex flex-col gap-4'>
          {list.events.length === 0 ? (
            <Notice>
              {t.empty}
              {list.page > 1 && (
                <Link href={path} className={buttonStyles({ variant: 'link' })}>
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
                  href={listHref(path, list.page - 1)}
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
                  href={listHref(path, list.page + 1)}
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
