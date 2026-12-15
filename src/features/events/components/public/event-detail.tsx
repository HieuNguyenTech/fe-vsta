import Image from 'next/image';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { breadcrumbData, JsonLd } from '@/components/json-ld';
import { buttonStyles, containerClass, focusRing } from '@/features/landing/components/primitives';
import { RichContent } from '@/features/landing/components/rich-content';
import { formatDate, interpolate } from '@/i18n/format';
import { eventsPath, localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { siteUrl } from '@/lib/site-url';
import { cn } from '@/lib/utils';
import type { EventDetail } from '../../api/types';
import { formatEventPeriod, formatStart, speakerInitials } from '../../utils/format';
import { googleCalendarUrl } from '../../utils/google-calendar';
import { RegistrationPanel } from './registration-panel';

const headingClass = 'text-lg/[1.4] font-bold text-vsta-fg-950';
const badgeClass =
  'inline-flex h-7 items-center rounded-full border px-3 text-[13px]/[1.5] font-medium';

/** The public page of one event, with its registration form. */
export async function EventDetailPage({ event }: { event: EventDetail }) {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  const text = t.eventPage;
  const title = event.title[locale];
  const venue = event.venue[locale] || event.city[locale];
  const content = event.content[locale];
  const description = event.description[locale];
  const base = await siteUrl();
  const pageUrl = new URL(eventsPath(locale, event.slug[locale]), base).href;
  const eventData = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: title,
    description: description || undefined,
    startDate: event.startAt,
    endDate: event.endAt,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: venue
      ? {
          '@type': 'Place',
          name: event.venue[locale] || event.city[locale],
          address: [event.venue[locale], event.city[locale]].filter(Boolean).join(', ')
        }
      : undefined,
    image: event.coverImageUrl ? [new URL(event.coverImageUrl, base).href] : undefined,
    organizer: event.organizer[locale]
      ? { '@type': 'Organization', name: event.organizer[locale] }
      : undefined,
    url: pageUrl,
    inLanguage: locale
  };
  const trail = breadcrumbData(base, [
    { name: t.common.menu.home.label, path: localePath(locale) },
    { name: t.common.menu.news.mobileLabel ?? '', path: localePath(locale, 'news') },
    { name: text.title, path: eventsPath(locale) },
    { name: title, path: eventsPath(locale, event.slug[locale]) }
  ]);
  const googleUrl = googleCalendarUrl({
    title,
    startAt: event.startAt,
    endAt: event.endAt,
    location: [event.venue[locale], event.city[locale]].filter(Boolean).join(', '),
    details: [description, pageUrl].filter(Boolean).join('\n\n')
  });
  const note = [
    event.registrationNote[locale],
    event.registrationDeadline &&
      interpolate(text.deadline, {
        // Noon in Vietnam, so the day never shifts.
        date: formatDate(`${event.registrationDeadline}T12:00:00+07:00`, locale)
      })
  ]
    .filter(Boolean)
    .join(' ');
  const details = [
    [text.time, formatStart(event.startAt, locale)],
    [text.place, event.city[locale] || event.venue[locale]],
    [text.organizer, event.organizer[locale]],
    [text.fee, event.fee[locale]],
    [text.seats, event.remainingSeats === null ? '' : String(event.remainingSeats)]
  ].filter(([, value]) => value);

  return (
    <>
      <div className='border-b border-vsta-bg-300 bg-vsta-bg-100 py-6 lg:py-8'>
        <div className={cn(containerClass, 'flex flex-col gap-3')}>
          <nav aria-label={t.contentPage.breadcrumb}>
            <ol className='flex flex-wrap items-center gap-2 text-[13px]/[1.5] text-vsta-fg-800'>
              {[
                { href: localePath(locale), label: t.common.menu.home.label },
                {
                  href: localePath(locale, 'news'),
                  label: t.common.menu.news.mobileLabel
                },
                { href: eventsPath(locale), label: text.title }
              ].map((crumb, index) => (
                <li key={crumb.href} className='flex items-center gap-2'>
                  {index > 0 && (
                    <span aria-hidden className='text-vsta-fg-400'>
                      /
                    </span>
                  )}
                  <Link
                    href={crumb.href}
                    className={cn('rounded-[4px] text-vsta-primary-700 hover:underline', focusRing)}
                  >
                    {crumb.label}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          {event.registrationOpen && (
            <p className='flex flex-wrap gap-2'>
              <span
                className={cn(
                  badgeClass,
                  'border-vsta-primary-400 bg-vsta-primary-100 text-vsta-primary-900'
                )}
              >
                {text.open}
              </span>
            </p>
          )}
          <h1 className='max-w-[720px] text-2xl/[1.3] font-bold break-words text-vsta-fg-950 lg:text-[32px]/[1.3]'>
            {title}
          </h1>
          <p className='text-sm/[1.6] text-vsta-fg-700'>
            {[formatEventPeriod(event.startAt, event.endAt, locale), venue]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {/* On small screens the form comes after the article. */}
          {event.registrationOpen && (
            <a href='#registration' className={buttonStyles({ className: 'w-fit lg:hidden' })}>
              {text.register}
              <Icons.arrowDown aria-hidden className='size-4' />
            </a>
          )}
        </div>
      </div>

      <div
        className={cn(
          containerClass,
          'grid items-start gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10 lg:py-10'
        )}
      >
        <article className='flex min-w-0 flex-col gap-8'>
          {event.coverImageUrl && (
            // Uploaded to the backend, whose host differs between environments.
            <Image
              src={event.coverImageUrl}
              alt=''
              width={1200}
              height={560}
              unoptimized
              loading='eager'
              className='aspect-[15/7] w-full rounded-[8px] bg-vsta-bg-200 object-cover'
            />
          )}

          {(content || description) && (
            <section className='flex flex-col gap-3'>
              <h2 className={headingClass}>{text.about}</h2>
              {content ? (
                <RichContent content={content} />
              ) : (
                <p className='text-[15px]/[1.7] break-words text-vsta-fg-800'>{description}</p>
              )}
            </section>
          )}

          {event.agenda.length > 0 && (
            <section className='flex flex-col gap-3'>
              <h2 className={headingClass}>{text.agenda}</h2>
              <ol className='border-t border-vsta-bg-300'>
                {event.agenda.map((item, index) => (
                  <li
                    // Two items may share a time and a title.
                    key={`${index}-${item.time}`}
                    className='flex gap-6 border-b border-vsta-bg-300 py-3'
                  >
                    <span className='w-14 shrink-0 text-sm/[1.6] font-bold text-vsta-primary-800 tabular-nums'>
                      {item.time}
                    </span>
                    <span className='min-w-0 text-sm/[1.6] break-words text-vsta-fg-900'>
                      {item.title[locale]}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {event.speakers.length > 0 && (
            <section className='flex flex-col gap-3'>
              <h2 className={headingClass}>{text.speakers}</h2>
              <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3'>
                {event.speakers.map((speaker, index) => (
                  <li
                    key={`${index}-${speaker.memberId}`}
                    className='flex flex-col items-center gap-2 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 px-3 py-4 text-center'
                  >
                    {speaker.avatarUrl ? (
                      <Image
                        src={speaker.avatarUrl}
                        alt=''
                        width={44}
                        height={44}
                        unoptimized
                        className='size-11 rounded-full object-cover'
                      />
                    ) : (
                      <span
                        aria-hidden
                        className='flex size-11 items-center justify-center rounded-full bg-vsta-secondary-100 font-bold text-vsta-primary-800'
                      >
                        {speakerInitials(speaker.name)}
                      </span>
                    )}
                    <span className='text-sm/[1.4] font-bold break-words text-vsta-fg-950'>
                      {speaker.name}
                    </span>
                    {speaker.organization[locale] && (
                      <span className='text-[13px]/[1.5] break-words text-vsta-fg-700'>
                        {speaker.organization[locale]}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <aside className='flex min-w-0 flex-col gap-4'>
          {event.registrationEnabled && (
            <div id='registration' className='scroll-mt-20'>
              <RegistrationPanel
                eventId={event.id}
                status={
                  event.registrationOpen ? 'open' : event.remainingSeats === 0 ? 'full' : 'closed'
                }
                note={note}
                remainingSeats={event.remainingSeats}
              />
            </div>
          )}
          <div className='rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-5'>
            <h2 className='border-b border-vsta-bg-300 pb-3 text-base/[1.4] font-bold text-vsta-fg-950'>
              {text.info}
            </h2>
            <dl>
              {details.map(([label, value]) => (
                <div
                  key={label}
                  className='grid grid-cols-[110px_minmax(0,1fr)] gap-3 border-b border-vsta-bg-200 py-3 text-[13px]/[1.5]'
                >
                  <dt className='text-vsta-fg-700'>{label}</dt>
                  <dd className='font-bold break-words text-vsta-fg-950'>{value}</dd>
                </div>
              ))}
            </dl>
            <div className='mt-4 flex flex-col items-center gap-1'>
              <a
                href={googleUrl}
                target='_blank'
                rel='noopener noreferrer'
                className={buttonStyles({ className: 'w-full px-2' })}
              >
                <Icons.calendar aria-hidden className='size-4' />
                {text.addToGoogle}
              </a>
              <a
                href={`${PUBLIC_BACKEND_URL}/events/${event.id}/calendar.ics?lang=${locale}`}
                className={buttonStyles({ variant: 'link' })}
              >
                <Icons.download aria-hidden className='size-4' />
                {text.downloadIcs}
              </a>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
