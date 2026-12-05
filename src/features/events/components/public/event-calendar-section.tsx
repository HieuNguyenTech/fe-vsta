import { getDictionary, getLocale } from '@/i18n/server';
import { eventsPath } from '@/i18n/routes';
import { getEventsBetween } from '../../server';
import { monthGrid, readMonth, vietnamDay } from '../../utils/calendar';
import { EventCalendar, type CalendarEvent } from './event-calendar';

async function load(from: string, to: string) {
  try {
    return await getEventsBetween(from, to);
  } catch (error) {
    // The calendar still shows its days without the events.
    console.error(error);
    return null;
  }
}

/** The month the URL asks for, with its events. */
export async function EventCalendarSection({ month: requested }: { month?: string }) {
  const [locale, { eventPage: t }] = await Promise.all([getLocale(), getDictionary()]);
  const today = vietnamDay(new Date().toISOString());
  const month = readMonth(requested, today.slice(0, 7));
  const days = monthGrid(month);
  const events = await load(`${days[0]}T00:00:00+07:00`, `${days.at(-1)}T23:59:59+07:00`);

  const items: CalendarEvent[] = (events ?? []).map((event) => ({
    id: event.id,
    href: eventsPath(locale, event.slug[locale]),
    title: event.title[locale],
    description: event.description[locale],
    startAt: event.startAt,
    endAt: event.endAt,
    location: [event.venue[locale], event.city[locale]].filter(Boolean).join(', '),
    registrationOpen: event.registrationOpen
  }));

  return (
    <div className='flex flex-col gap-4'>
      {!events && (
        <p role='alert' className='text-sm/[1.6] text-vsta-fg-700'>
          {t.unavailable}
        </p>
      )}
      <EventCalendar
        // A new month starts without a selected day.
        key={month}
        month={month}
        today={today}
        events={items}
        locale={locale}
        path={eventsPath(locale)}
        t={t}
      />
    </div>
  );
}
