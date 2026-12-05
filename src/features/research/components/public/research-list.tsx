import Link from 'next/link';
import { pickText } from '@/features/members/localized';
import { Icons } from '@/components/icons';
import { Pager } from '@/components/pager/pager';
import { GALLERY_PAGE_SIZE, GALLERY_PAGE_SIZES, paginate } from '@/features/gallery/pagination';
import { Badge, buttonStyles, focusRing } from '@/features/landing/components/primitives';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { foldText } from '@/lib/fold-text';
import { cn } from '@/lib/utils';
import { RESEARCH_PROJECT_STATUSES, type ResearchProjectStatus } from '../../kinds';
import { getPublicResearchProjects } from '../../server';

/** `2024 – 2027`, `2024`, or nothing. */
export function formatPeriod(start: number | null, end: number | null) {
  if (start && end && start !== end) return `${start} – ${end}`;
  return String(start ?? end ?? '');
}

/** The public list of research projects, with a search box and a filter by status. */
export async function PublicResearchProjects({
  page: requestedPage,
  limit,
  search,
  status
}: {
  page: number;
  limit: number;
  search?: string;
  status?: ResearchProjectStatus;
}) {
  const [all, locale, dictionary] = await Promise.all([
    getPublicResearchProjects(),
    getLocale(),
    getDictionary()
  ]);
  const t = dictionary.contentPage.research;
  const pager = dictionary.memberPage;
  const path = localePath(locale, 'science.projects');

  const needle = search && foldText(search);
  const projects = all.filter(
    (item) =>
      (!status || item.status === status) &&
      (!needle || foldText(`${item.title.vi} ${item.title.en} ${item.code}`).includes(needle))
  );
  const present = RESEARCH_PROJECT_STATUSES.filter((item) =>
    all.some((one) => one.status === item)
  );
  const { page, items } = paginate(projects, requestedPage, limit);

  const href = (target: number, size = limit, filter = status) => {
    const query = new URLSearchParams();
    if (search) query.set('search', search);
    if (filter) query.set('status', filter);
    if (size !== GALLERY_PAGE_SIZE) query.set('limit', String(size));
    if (target > 1) query.set('page', String(target));
    const text = query.toString();
    return text ? `${path}?${text}` : path;
  };

  return (
    <div className='flex flex-col gap-5'>
      <form action={path} role='search' className='flex gap-2'>
        {status && <input type='hidden' name='status' value={status} />}
        <input
          type='search'
          name='search'
          defaultValue={search}
          maxLength={100}
          aria-label={t.search}
          placeholder={t.searchPlaceholder}
          className={cn(
            'h-10 min-w-0 flex-1 rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-50 px-3 text-sm',
            focusRing
          )}
        />
        <button type='submit' className={buttonStyles()}>
          {t.search}
        </button>
      </form>

      {present.length > 1 && (
        <nav aria-label={t.statusFilter} className='flex flex-wrap gap-2'>
          {[undefined, ...present].map((item) => (
            <Link
              key={item ?? 'all'}
              href={href(1, limit, item)}
              aria-current={item === status ? 'true' : undefined}
              className={cn(
                'rounded-full border px-4 py-1.5 text-[13px] font-semibold',
                item === status
                  ? 'border-vsta-primary-700 bg-vsta-primary-700 text-white'
                  : 'border-vsta-bg-300 bg-vsta-bg-50 text-vsta-fg-900 hover:bg-vsta-bg-200',
                focusRing
              )}
            >
              {item ? t.statuses[item] : t.allStatuses}
            </Link>
          ))}
        </nav>
      )}

      {projects.length === 0 ? (
        <p className='py-8 text-center text-sm text-vsta-fg-700'>{t.empty}</p>
      ) : (
        <ul className='flex flex-col gap-3'>
          {items.map((item) => (
            <li
              key={item.id}
              className='flex flex-col gap-3 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 lg:p-5'
            >
              <div className='flex min-w-0 flex-col gap-2'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge variant={item.status === 'completed' ? 'dark' : 'valid'}>
                    {t.statuses[item.status]}
                  </Badge>
                  {pickText(item.field, locale) && (
                    <Badge variant='valid'>{pickText(item.field, locale)}</Badge>
                  )}
                </div>
                <h3 className='text-base/[1.4] font-bold text-vsta-fg-950'>
                  <Link
                    href={`${path}/${item.slug}`}
                    className={cn('rounded-[4px] hover:underline', focusRing)}
                  >
                    {pickText(item.title, locale)}
                  </Link>
                </h3>
                <p className='text-[13px]/[1.5] text-vsta-fg-700'>
                  {[
                    item.code,
                    formatPeriod(item.startYear, item.endYear),
                    pickText(item.hostOrganization, locale) &&
                      `${t.host}: ${pickText(item.hostOrganization, locale)}`
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <Link
                href={`${path}/${item.slug}`}
                aria-label={`${t.viewDetail}: ${pickText(item.title, locale)}`}
                className={cn(buttonStyles({ variant: 'link' }), 'w-fit shrink-0')}
              >
                {t.viewDetail}
                <Icons.arrowRight aria-hidden className='size-4' />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {projects.length > 0 && (
        <Pager
          page={page}
          limit={limit}
          total={projects.length}
          count={items.length}
          sizes={GALLERY_PAGE_SIZES}
          pageHref={href}
          sizeHref={(size) => href(1, size)}
          labels={{
            pagination: pager.pagination,
            pageSize: pager.pageSizeLabel,
            perPage: pager.perPage,
            range: pager.range,
            previous: pager.previous,
            next: pager.next,
            pageOf: pager.pageOf
          }}
        />
      )}
    </div>
  );
}
