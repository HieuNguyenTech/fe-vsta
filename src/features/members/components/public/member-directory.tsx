import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Pager } from '@/components/pager/pager';
import { Badge, focusRing } from '@/features/landing/components/primitives';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { pickText } from '../../localized';
import { getPublicBranches } from '@/features/branches/server';
import { DIRECTORY_PAGE_SIZES, getMemberDirectory } from '../../server';

/** The organisations that are members, each leading to its page. */
export async function MemberDirectory({
  page,
  search,
  limit,
  branch
}: {
  page: number;
  search?: string;
  limit: number;
  branch?: string;
}) {
  const [locale, { memberPage: t }, { data, meta }, branches] = await Promise.all([
    getLocale(),
    getDictionary(),
    getMemberDirectory(page, search, limit, branch),
    getPublicBranches().catch(() => [])
  ]);
  const path = localePath(locale, 'members.directory');
  const pageHref = (target: number, size = limit) => {
    const query = new URLSearchParams();
    if (search) query.set('search', search);
    if (branch) query.set('branch', branch);
    if (size !== DIRECTORY_PAGE_SIZES[0]) query.set('limit', String(size));
    if (target > 1) query.set('page', String(target));
    const text = query.toString();
    return text ? `${path}?${text}` : path;
  };

  return (
    <div className='flex flex-col gap-5'>
      <form
        action={path}
        role='search'
        aria-label={t.directorySearch}
        className='flex flex-col gap-2 sm:flex-row'
      >
        <input
          type='search'
          name='search'
          defaultValue={search}
          maxLength={100}
          placeholder={t.directorySearchPlaceholder}
          aria-label={t.directorySearch}
          className={cn(
            'h-11 min-w-0 flex-1 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 px-3 text-sm text-vsta-fg-950 placeholder:text-vsta-fg-600',
            focusRing
          )}
        />
        <select
          name='branch'
          defaultValue={branch ?? ''}
          aria-label={t.branchFilter}
          className={cn(
            'h-11 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 px-3 text-sm text-vsta-fg-950 sm:w-60',
            focusRing
          )}
        >
          <option value=''>{t.allBranches}</option>
          {branches.map((item) => (
            <option key={item.id} value={item.name}>
              {item.name}
            </option>
          ))}
        </select>
        <button
          type='submit'
          className={cn(
            'inline-flex h-11 items-center justify-center gap-2 rounded-[8px] bg-vsta-primary-700 px-5 text-sm font-semibold text-white hover:bg-vsta-primary-800',
            focusRing
          )}
        >
          <Icons.search aria-hidden className='size-4' />
          {t.directorySearchSubmit}
        </button>
        {(search || branch) && (
          <Link
            href={path}
            className={cn(
              'inline-flex h-11 items-center justify-center rounded-[8px] border border-vsta-bg-300 px-4 text-sm font-semibold text-vsta-fg-800 hover:bg-vsta-bg-100',
              focusRing
            )}
          >
            {t.directorySearchClear}
          </Link>
        )}
      </form>
      {!data.length ? (
        <p className='text-[15px] text-vsta-fg-700'>
          {search || branch
            ? interpolate(t.directoryNoResults, {
                search: [search, branch].filter(Boolean).join(' · ')
              })
            : t.emptyDirectory}
        </p>
      ) : (
        <p className='text-[13px] font-semibold text-vsta-primary-700'>
          {interpolate(t.directoryTotal, { count: meta.total })}
        </p>
      )}
      <ul className='grid gap-4 sm:grid-cols-2'>
        {data.map((member) => {
          const activity = pickText(member.activity, locale);
          const details = [
            { icon: Icons.mapPin, value: member.province },
            {
              icon: Icons.badgeCheck,
              value: member.taxCode && `${t.taxCode}: ${member.taxCode}`
            },
            { icon: Icons.phone, value: member.publicPhone },
            { icon: Icons.mail, value: member.publicEmail }
          ].filter((item) => item.value);

          return (
            <li key={member.id}>
              <Link
                href={`${path}/${member.slug || member.id}`}
                className={cn(
                  'group flex h-full flex-col gap-3 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 transition-colors hover:border-vsta-primary-400 hover:shadow-sm',
                  focusRing
                )}
              >
                <span className='flex gap-3'>
                  <span
                    aria-hidden
                    className='flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-vsta-bg-300 bg-vsta-secondary-100 text-lg font-bold text-vsta-primary-800'
                  >
                    {member.logo ? (
                      <img src={member.logo} alt='' className='size-full object-contain' />
                    ) : (
                      member.name.trim().charAt(0).toUpperCase()
                    )}
                  </span>
                  <span className='flex min-w-0 flex-col gap-1'>
                    {Boolean(member.branches?.length) && (
                      <span className='flex flex-wrap gap-1.5'>
                        {member.branches?.map((name) => (
                          <Badge key={name} variant='valid'>
                            {name}
                          </Badge>
                        ))}
                      </span>
                    )}
                    <span className='text-[15px]/[1.4] font-bold break-words text-vsta-fg-950 group-hover:text-vsta-primary-700'>
                      {member.name}
                    </span>
                    {activity && (
                      <span className='line-clamp-2 text-[13px]/[1.5] font-medium text-vsta-primary-700'>
                        {activity}
                      </span>
                    )}
                  </span>
                </span>
                {details.length > 0 && (
                  <span className='flex flex-col gap-1 border-t border-vsta-bg-200 pt-3 text-[13px]/[1.5] text-vsta-fg-700'>
                    {details.map(({ icon: Icon, value }) => (
                      <span key={value} className='flex items-center gap-2'>
                        <Icon aria-hidden className='size-3.5 shrink-0 text-vsta-primary-700' />
                        <span className='min-w-0 break-words'>{value}</span>
                      </span>
                    ))}
                  </span>
                )}
                <span className='mt-auto flex items-center justify-between gap-3 border-t border-vsta-bg-200 pt-3 text-[13px]'>
                  <span className='text-vsta-fg-700'>
                    {member.joinedYear
                      ? interpolate(t.memberSince, { year: member.joinedYear })
                      : null}
                  </span>
                  <span className='inline-flex items-center gap-1 text-sm font-semibold text-vsta-primary-700'>
                    {t.viewProfile}
                    <Icons.arrowRight aria-hidden className='size-4' />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {data.length > 0 && (
        <Pager
          page={page}
          limit={limit}
          total={meta.total}
          count={data.length}
          sizes={DIRECTORY_PAGE_SIZES}
          pageHref={pageHref}
          sizeHref={(size) => pageHref(1, size)}
          labels={{
            pagination: t.pagination,
            pageSize: t.pageSizeLabel,
            perPage: t.perPage,
            range: t.range,
            previous: t.previous,
            next: t.next,
            pageOf: t.pageOf
          }}
        />
      )}
    </div>
  );
}
