import Link from 'next/link';
import { Icons } from '@/components/icons';
import { focusRing } from '@/features/landing/components/primitives';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { getMemberDirectory } from '../../server';

/** The organisations that are members, each leading to its page. */
export async function MemberDirectory({ page }: { page: number }) {
  const [locale, { memberPage: t }, { data, meta }] = await Promise.all([
    getLocale(),
    getDictionary(),
    getMemberDirectory(page)
  ]);
  const path = localePath(locale, 'members.directory');
  const pageClass = cn(
    'rounded-[4px] text-sm font-semibold text-vsta-primary-700 hover:underline',
    focusRing
  );

  if (!data.length) return <p className='text-[15px] text-vsta-fg-700'>{t.emptyDirectory}</p>;

  return (
    <div className='flex flex-col gap-4'>
      <ul className='grid gap-3 sm:grid-cols-2'>
        {data.map((member) => (
          <li key={member.id}>
            <Link
              href={`${path}/${member.id}`}
              className={cn(
                'flex h-full gap-3 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 transition-colors hover:border-vsta-primary-400',
                focusRing
              )}
            >
              <span
                aria-hidden
                className='flex size-11 shrink-0 items-center justify-center rounded-full bg-vsta-secondary-100 font-bold text-vsta-primary-800'
              >
                {member.name.trim().charAt(0).toUpperCase()}
              </span>
              <span className='flex min-w-0 flex-col gap-1'>
                <span className='text-sm/[1.4] font-bold break-words text-vsta-fg-950'>
                  {member.name}
                </span>
                <span className='text-[13px]/[1.5] text-vsta-fg-700'>
                  {[member.province, member.activity].filter(Boolean).join(' · ')}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {meta.totalPages > 1 && (
        <nav className='flex items-center justify-between gap-4' aria-label={t.pagination}>
          {page > 1 ? (
            <Link href={`${path}?page=${page - 1}`} className={pageClass}>
              <Icons.chevronLeft aria-hidden className='inline size-4' />
              {t.previous}
            </Link>
          ) : (
            <span />
          )}
          <span className='text-[13px] text-vsta-fg-600'>
            {interpolate(t.pageOf, { page, total: meta.totalPages })}
          </span>
          {page < meta.totalPages ? (
            <Link href={`${path}?page=${page + 1}`} className={pageClass}>
              {t.next}
              <Icons.chevronRight aria-hidden className='inline size-4' />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
