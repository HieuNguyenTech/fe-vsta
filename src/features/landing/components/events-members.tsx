import Link from 'next/link';
import { Icons } from '@/components/icons';
import { UpcomingEvents } from '@/features/events/components/public/upcoming-events';
import { interpolate } from '@/i18n/format';
import { eventsPath, localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { NO_PAGE } from '../constants/navigation';
import { buttonStyles, containerClass, focusRing, Responsive, SectionHeading } from './primitives';

const MEMBERS = [
  { initials: 'A', province: 'dakLak' },
  { initials: 'B', province: 'socTrang' },
  { initials: 'C', province: 'haNoi' },
  { initials: 'D', province: 'canTho' },
  { initials: 'E', province: 'kienGiang' },
  { initials: 'F', province: 'canTho' }
] as const;

/** Members rotate on every page load so none of them is always listed first. */
function shuffle<T>(items: readonly T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export async function EventsMembers() {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  const members = shuffle(MEMBERS);

  return (
    <section
      id='su-kien'
      className='scroll-mt-16 border-y border-vsta-bg-200 py-14 lg:border-vsta-bg-300'
    >
      <div className={cn(containerClass, 'grid gap-6 lg:grid-cols-2 lg:gap-12')}>
        <div className='flex flex-col gap-6 lg:gap-4'>
          <SectionHeading
            eyebrow={t.home.events.eyebrow}
            title={t.home.events.title}
            linkLabel={t.common.viewAll}
            linkHref={eventsPath(locale)}
          />
          <UpcomingEvents locale={locale} t={t.eventPage} />
          {/* The heading's link is desktop only. */}
          <Link
            href={eventsPath(locale)}
            className={cn(buttonStyles({ variant: 'link' }), 'w-fit lg:hidden')}
          >
            {t.common.viewAll}
            <Icons.arrowRight className='size-4' />
          </Link>
        </div>

        <div id='hoi-vien' className='flex scroll-mt-20 flex-col gap-6'>
          <SectionHeading
            eyebrow={t.home.members.eyebrow}
            title={t.home.members.title}
            description={t.home.members.description}
            showDescriptionOnMobile
            linkLabel={t.home.members.list}
            linkHref={localePath(locale, 'members.directory')}
          />
          <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4'>
            {members.map((member) => (
              <li key={member.initials} className='flex'>
                <a
                  href={NO_PAGE}
                  className={cn(
                    'flex w-full flex-col items-center gap-2 rounded-[12px] border border-vsta-bg-300 bg-vsta-bg-50 px-4 py-6 text-center transition-colors hover:border-vsta-primary-400',
                    focusRing
                  )}
                >
                  <span className='flex size-14 items-center justify-center rounded-full bg-vsta-secondary-100 text-lg/[1.35] font-bold text-vsta-primary-800'>
                    {member.initials}
                  </span>
                  <span className='text-base/[1.4] font-bold text-vsta-fg-950'>
                    {interpolate(t.home.members.sampleName, { initials: member.initials })}
                  </span>
                  <span className='text-[13px]/[1.5] text-vsta-fg-700'>
                    {t.home.members.provinces[member.province]}
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <div className='flex flex-col gap-1 rounded-[12px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 lg:flex-row lg:items-center lg:justify-between lg:gap-2 lg:px-6'>
            <p className='text-[15px]/[1.6] text-vsta-fg-800'>
              <strong className='font-bold'>218</strong>{' '}
              <Responsive full={t.home.members.summary} short={t.home.members.shortSummary} />
            </p>
            <p className='text-[13px]/[1.5] text-vsta-fg-700'>{t.home.members.updated}</p>
          </div>
          <Link
            href={localePath(locale, 'members.directory')}
            className={cn(buttonStyles(), 'lg:hidden')}
          >
            {t.home.members.list}
            <Icons.arrowRight className='size-4' />
          </Link>
        </div>
      </div>
    </section>
  );
}
