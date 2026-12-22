import Link from 'next/link';
import { Icons } from '@/components/icons';
import { UpcomingEvents } from '@/features/events/components/public/upcoming-events';
import { interpolate } from '@/i18n/format';
import { eventsPath, localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { getHomeBranches, getHomeMembers } from '../server';
import { MemberRotator } from './member-rotator';
import { buttonStyles, containerClass, SectionHeading } from './primitives';

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export async function EventsMembers() {
  const [locale, t, directory, branches] = await Promise.all([
    getLocale(),
    getDictionary(),
    getHomeMembers(),
    getHomeBranches()
  ]);
  const members = shuffle(directory?.data ?? []);

  return (
    <section
      id='su-kien'
      className='scroll-mt-[74px] border-y border-vsta-bg-200 py-14 lg:border-vsta-bg-300'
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
            centerLink
            linkLabel={t.home.members.list}
            linkHref={localePath(locale, 'members.directory')}
          />
          {members.length === 0 && (
            <p className='flex min-h-32 items-center justify-center rounded-[8px] border border-dashed border-vsta-bg-400 bg-vsta-bg-100 p-6 text-center text-[15px]/[1.6] text-vsta-fg-700'>
              {directory ? t.home.members.empty : t.home.members.unavailable}
            </p>
          )}
          {members.length > 0 && <MemberRotator members={members} locale={locale} />}
          {directory && branches && (
            <p className='rounded-[12px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 text-[15px]/[1.6] text-vsta-fg-800 lg:px-6'>
              {interpolate(t.home.members.summary, {
                members: directory.meta.total,
                branches: branches.length
              })}
            </p>
          )}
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
