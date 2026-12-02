import Link from 'next/link';
import { Breadcrumbs } from '@/features/landing/components/content-page';
import { findSection } from '@/features/landing/constants/navigation';
import { getMenuPages } from '@/features/landing/menu-pages';
import { getDictionary, getLocale } from '@/i18n/server';
import { getSectionRoute, localePath } from '@/i18n/routes';
import { getPublicBranch } from '../../server';

export async function BranchDetail({ id }: { id: string }) {
  const [locale, { memberPage: t, common }, result, menuPages] = await Promise.all([
    getLocale(),
    getDictionary(),
    getPublicBranch(id),
    getMenuPages()
  ]);
  if (!result) return null;

  const { branch, members } = result;
  const sectionRoute = getSectionRoute('members');
  const section = findSection(common.menu, locale, sectionRoute.slug[locale], menuPages);
  const page = section?.items?.find((item) => item.pageId === 'branches');
  if (!section || !page) return null;

  return (
    <div>
      <div className='border-b border-vsta-bg-200 bg-vsta-bg-100 px-4 py-3 lg:px-8'>
        <div className='mx-auto max-w-[1180px]'>
          <Breadcrumbs section={section} page={page} title={branch.name} tone='light' />
        </div>
      </div>
      <header className='px-4 py-6 lg:px-8'>
        <div className='mx-auto max-w-[1180px] px-8'>
          <div className='mt-4 flex flex-wrap items-center gap-2'>
            <span className='rounded-full bg-vsta-secondary-100 px-3 py-1 text-xs font-semibold text-vsta-primary-800'>
              {t.branches.memberCount.replace('{count}', String(branch.memberCount))}
            </span>
            <span className='rounded-full border border-vsta-bg-300 px-3 py-1 text-xs text-vsta-fg-700'>
              {branch.status === 'active' ? t.branches.active : t.branches.inactive}
            </span>
          </div>
          <h1 className='mt-3 text-3xl font-bold tracking-tight text-vsta-fg-950'>{branch.name}</h1>
          <p className='mt-2 max-w-3xl text-sm text-vsta-fg-700'>
            {[branch.scope].filter(Boolean).join(' · ')}
          </p>
        </div>
      </header>
      <div className='mx-auto grid max-w-[1180px] gap-8 px-4 py-7 md:grid-cols-[minmax(0,1fr)_360px] md:items-start md:px-8'>
        <div className='flex flex-col gap-6'>
          <section>
            <h2 className='text-lg font-bold text-vsta-fg-950'>{t.branches.introductionTitle}</h2>
            <p className='mt-2 text-[15px] leading-7 text-vsta-fg-800'>
              {branch.description || branch.scope || t.branches.noDescription}
            </p>
            <div className='mt-4 flex flex-wrap gap-2'>
              <span className='rounded-full border border-vsta-bg-300 bg-vsta-bg-50 px-3 py-1.5 text-xs text-vsta-fg-700'>
                {t.branches.memberCount.replace('{count}', String(branch.memberCount))}
              </span>
              {branch.scope && (
                <span className='rounded-full border border-vsta-bg-300 bg-vsta-bg-50 px-3 py-1.5 text-xs text-vsta-fg-700'>
                  {branch.scope}
                </span>
              )}
            </div>
          </section>
          <section>
            <h2 className='mb-3 text-lg font-bold text-vsta-fg-950'>
              {t.branches.featuredMembers}
            </h2>
            {members.length === 0 ? (
              <div className='rounded-[10px] border border-dashed border-vsta-bg-300 bg-vsta-bg-50 px-4 py-4 text-sm text-vsta-fg-700'>
                {t.branches.noMembers}
              </div>
            ) : (
              <div className='grid gap-3 sm:grid-cols-2'>
                {members.map((member) => (
                  <article
                    key={member.id}
                    className='rounded-[9px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 shadow-sm transition-shadow hover:shadow-md'
                  >
                    <div className='flex items-center gap-3'>
                      <span className='flex size-10 items-center justify-center rounded-[7px] bg-vsta-secondary-100 font-bold text-vsta-primary-800'>
                        {member.name.trim().slice(0, 2).toUpperCase()}
                      </span>
                      <div className='min-w-0'>
                        <h3 className='truncate font-bold text-vsta-fg-950'>{member.name}</h3>
                        <p className='text-xs text-vsta-fg-700'>{branch.name}</p>
                      </div>
                    </div>
                    {member.province && (
                      <p className='mt-4 border-t border-vsta-bg-200 pt-3 text-sm text-vsta-fg-700'>
                        ⌖ {member.province}
                      </p>
                    )}
                    {member.joinedYear && (
                      <p className='mt-3 border-t border-vsta-bg-200 pt-3 text-xs text-vsta-fg-700'>
                        {t.branches.memberSince.replace('{year}', String(member.joinedYear))}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
        <aside className='flex flex-col gap-4 md:sticky md:top-6'>
          <InfoCard title={t.branches.executiveBoard}>
            {[
              ...(branch.leader ? [{ name: branch.leader.name, role: t.branches.leader }] : []),
              ...(branch.deputies ?? []).map((deputy) => ({
                name: deputy.name,
                role: t.branches.deputy
              }))
            ].map((officer) => (
              <div
                key={`${officer.role}-${officer.name}`}
                className='flex items-center gap-3 border-t border-vsta-bg-200 py-3 first:border-t-0'
              >
                <span className='flex size-9 items-center justify-center rounded-full bg-vsta-secondary-100 text-xs font-bold text-vsta-primary-800'>
                  {officer.name.slice(0, 2).toUpperCase()}
                </span>
                <span>
                  <strong className='block text-sm'>{officer.name}</strong>
                  <small className='text-vsta-fg-700'>{officer.role}</small>
                </span>
              </div>
            ))}
          </InfoCard>
          <InfoCard title={t.branches.contactTitle}>
            {branch.email && <InfoRow label='Email' value={branch.email} />}
            {branch.phone && <InfoRow label={t.branches.phone} value={branch.phone} />}
            <Link
              href={localePath(locale, 'members.join')}
              className='mt-3 flex items-center justify-center gap-2 rounded-[7px] bg-vsta-primary-700 px-4 py-3 text-sm font-semibold text-white hover:bg-vsta-primary-800'
            >
              {common.menu.members.pages.join}
              <span aria-hidden>→</span>
            </Link>
          </InfoCard>
        </aside>
      </div>
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className='rounded-[10px] border border-vsta-bg-300 bg-vsta-bg-50 p-4'>
      <h2 className='font-bold'>{title}</h2>
      <div className='mt-3'>{children}</div>
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <p className='flex justify-between gap-3 border-t border-vsta-bg-200 py-3 text-sm first:border-t-0'>
      <span>{label}</span>
      <strong className='text-right'>{value}</strong>
    </p>
  );
}
