import type { Dictionary, Locale } from '@/i18n/config';
import { getUpcomingEvents } from '../../server';
import { EventCard } from './event-card';

const SHOWN = 3;

async function load() {
  try {
    return (await getUpcomingEvents({ limit: SHOWN })).data;
  } catch (error) {
    // The rest of the home page still works without the events.
    console.error(error);
    return null;
  }
}

/** The next events, for the home page. */
export async function UpcomingEvents({
  locale,
  t
}: {
  locale: Locale;
  t: Dictionary['eventPage'];
}) {
  const events = await load();

  if (!events?.length) {
    return (
      <p className='flex min-h-32 items-center justify-center rounded-[8px] border border-dashed border-vsta-bg-400 bg-vsta-bg-100 p-6 text-center text-[15px]/[1.6] text-vsta-fg-700'>
        {events ? t.empty : t.unavailable}
      </p>
    );
  }

  return events.map((event) => <EventCard key={event.id} event={event} locale={locale} t={t} />);
}
