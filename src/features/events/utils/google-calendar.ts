/** `20261205T013000Z` */
const stamp = (instant: string) => new Date(instant).toISOString().replace(/[-:]|\.\d{3}/g, '');

/** The Google Calendar page that adds an event, already filled in, to the visitor's calendar. */
export function googleCalendarUrl(event: {
  title: string;
  startAt: string;
  endAt: string;
  location: string;
  details: string;
}) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${stamp(event.startAt)}/${stamp(event.endAt)}`,
    ctz: 'Asia/Ho_Chi_Minh'
  });
  if (event.location) params.set('location', event.location);
  if (event.details) params.set('details', event.details);
  return `https://calendar.google.com/calendar/render?${params}`;
}
