import Link from 'next/link';
import { Icons } from '@/components/icons';
import {
  Badge,
  buttonStyles,
  containerClass,
  Eyebrow,
  focusRing
} from '@/features/landing/components/primitives';
import type { Variety } from '@/features/varieties/api/types';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import type { PublicProfile } from '../../api/types';
import { VarietyShowcase } from './variety-showcase';

const cardClass = 'rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4';
const linkClass = cn('rounded-[4px] hover:underline', focusRing);

/** `Ông Nguyễn Văn Q` -> `VQ`: the first letters of the last two words. */
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

/** The page of one member. Everything shown was written by the member or the office. */
export async function MemberProfilePage({
  member,
  varieties
}: {
  member: PublicProfile;
  varieties: Variety[];
}) {
  const [locale, { common, memberPage: t }] = await Promise.all([getLocale(), getDictionary()]);
  const { profile } = member;
  const directory = localePath(locale, 'members.directory');
  const about = profile.about || member.introduction;
  const websiteLabel = profile.website?.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const summary = [
    member.taxCode && `${t.taxCode} ${member.taxCode}`,
    member.province,
    profile.activity
  ].filter(Boolean);
  const stats = [
    { value: member.joinedYear, label: t.stats.joinedYear },
    { value: profile.circulatingCount, label: t.stats.circulating },
    { value: profile.protectedCount, label: t.stats.protected },
    { value: profile.agentProvinceCount, label: t.stats.agentProvinces }
  ].filter((stat) => stat.value !== undefined);
  const contacts = [
    { icon: Icons.mapPin, label: t.address, value: profile.address },
    { icon: Icons.phone, label: t.phone, value: profile.publicPhone },
    {
      icon: Icons.mail,
      label: 'Email',
      value: profile.publicEmail,
      href: profile.publicEmail && `mailto:${profile.publicEmail}`
    },
    { icon: Icons.globe, label: 'Website', value: websiteLabel, href: profile.website }
  ].filter((contact) => contact.value);

  return (
    <>
      <div className='border-b border-vsta-bg-300 bg-vsta-bg-200 py-6 lg:py-8'>
        <div className={cn(containerClass, 'flex flex-col gap-5')}>
          <nav aria-label={t.breadcrumb}>
            <ol className='flex flex-wrap items-center gap-2 text-[13px] text-vsta-fg-800'>
              <li>
                <Link href={localePath(locale)} className={linkClass}>
                  {common.menu.home.label}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href={directory} className={linkClass}>
                  {common.menu.members.label}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current='page' className='font-semibold break-words'>
                {member.name}
              </li>
            </ol>
          </nav>
          <div className='flex flex-col gap-4 lg:flex-row lg:items-center'>
            <span
              aria-hidden
              className='flex size-[72px] shrink-0 items-center justify-center rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 text-2xl font-bold text-vsta-primary-700'
            >
              {member.name.trim().charAt(0).toUpperCase()}
            </span>
            <div className='flex min-w-0 flex-1 flex-col gap-2'>
              <div className='flex flex-wrap gap-2'>
                <Badge variant='valid'>{t.official}</Badge>
                {member.branch && <Badge variant='valid'>{member.branch}</Badge>}
                {member.joinedYear && (
                  <Badge variant='dark'>
                    {interpolate(t.memberSince, { year: member.joinedYear })}
                  </Badge>
                )}
              </div>
              <h1 className='text-2xl/[1.3] font-bold break-words text-vsta-fg-950 lg:text-[28px]'>
                {member.name}
              </h1>
              <p className='text-[13px]/[1.6] text-vsta-fg-700'>{summary.join(' · ')}</p>
            </div>
            <div className='flex flex-wrap items-center gap-4'>
              {profile.website && (
                <a href={profile.website} className={buttonStyles({ variant: 'link' })}>
                  {t.businessWebsite}
                  <Icons.arrowRight aria-hidden className='size-4' />
                </a>
              )}
              {(profile.publicEmail || profile.publicPhone) && (
                <a
                  href={
                    profile.publicEmail
                      ? `mailto:${profile.publicEmail}`
                      : `tel:${profile.publicPhone?.replace(/[^\d+]/g, '')}`
                  }
                  className={buttonStyles()}
                >
                  {t.contactBusiness}
                  <Icons.arrowRight aria-hidden className='size-4' />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      <div
        className={cn(
          containerClass,
          'grid items-start gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_285px] lg:py-10'
        )}
      >
        <div className='flex min-w-0 flex-col gap-10'>
          {(about || stats.length > 0) && (
            <section className='flex flex-col gap-3'>
              <Eyebrow>{t.aboutEyebrow}</Eyebrow>
              <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950'>{t.aboutTitle}</h2>
              {about && (
                <p className='text-sm/[1.7] break-words whitespace-pre-line text-vsta-fg-800'>
                  {about}
                </p>
              )}
              {stats.length > 0 && (
                <dl className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                  {stats.map((stat) => (
                    // The number reads first, while the label still names it for screen readers.
                    <div key={stat.label} className={cn(cardClass, 'flex flex-col-reverse gap-1')}>
                      <dt className='text-xs text-vsta-fg-700'>{stat.label}</dt>
                      <dd className='text-2xl font-bold text-vsta-primary-700'>{stat.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
          )}
          {varieties.length > 0 && <VarietyShowcase varieties={varieties} owner={member.name} />}
        </div>

        <aside className='flex flex-col gap-4'>
          {contacts.length > 0 && (
            <section className={cardClass}>
              <h2 className='mb-3 text-[15px] font-bold text-vsta-fg-950'>{t.contactTitle}</h2>
              <ul className='divide-y divide-vsta-bg-200'>
                {contacts.map(({ icon: Icon, label, value, href }) => (
                  <li key={label} className='flex gap-3 py-3 first:pt-0 last:pb-0'>
                    <Icon aria-hidden className='mt-0.5 size-4 shrink-0 text-vsta-primary-700' />
                    <div className='min-w-0 text-[13px]/[1.5]'>
                      <p className='text-xs text-vsta-fg-600'>{label}</p>
                      <p className='break-words text-vsta-fg-950'>
                        {href ? (
                          <a href={href} className={linkClass}>
                            {value}
                          </a>
                        ) : (
                          value
                        )}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {profile.representative && (
            <section className={cardClass}>
              <h2 className='mb-3 text-[15px] font-bold text-vsta-fg-950'>{t.representative}</h2>
              <Person name={profile.representative} detail={profile.representativeTitle} />
            </section>
          )}
          {member.related.length > 0 && (
            <section className={cn(cardClass, 'flex flex-col gap-3')}>
              <h2 className='text-[15px] font-bold text-vsta-fg-950'>{t.sameBranch}</h2>
              {member.related.map((other) => (
                <Link
                  key={other.id}
                  href={`${directory}/${other.id}`}
                  className={cn('rounded-[8px]', focusRing)}
                >
                  <Person name={other.name} detail={other.province} />
                </Link>
              ))}
              <Link
                href={directory}
                className={cn(buttonStyles({ variant: 'link' }), 'h-auto w-fit')}
              >
                {t.viewDirectory}
                <Icons.arrowRight aria-hidden className='size-4' />
              </Link>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

function Person({ name, detail }: { name: string; detail?: string }) {
  return (
    <div className='flex items-center gap-3 rounded-[8px] border border-vsta-bg-300 p-2.5'>
      <span
        aria-hidden
        className='flex size-9 shrink-0 items-center justify-center rounded-full bg-vsta-secondary-100 text-xs font-bold text-vsta-primary-800'
      >
        {initials(name)}
      </span>
      <div className='min-w-0 text-[13px]/[1.5]'>
        <p className='font-semibold break-words text-vsta-fg-950'>{name}</p>
        {detail && <p className='text-xs text-vsta-fg-600'>{detail}</p>}
      </div>
    </div>
  );
}
