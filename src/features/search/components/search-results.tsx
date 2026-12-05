import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Pager } from '@/components/pager/pager';
import { buttonStyles, focusRing } from '@/features/landing/components/primitives';
import { SearchForm } from '@/features/landing/components/search-form';
import { formatCount, interpolate } from '@/i18n/format';
import { searchPath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import {
  listPath,
  SEARCH_GROUPS,
  searchGroup,
  type SearchGroup,
  type SearchResult,
  type SearchResults as Results
} from '../server';

const PREVIEW_SIZE = 5;
export const SEARCH_PAGE_SIZES = [10, 20, 40] as const;

export async function SearchResults({
  query,
  group,
  page,
  limit
}: {
  query: string;
  /** Lists one group page by page; without it every group shows its first matches. */
  group?: SearchGroup;
  page: number;
  limit: number;
}) {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  const t = dictionary.common.searchPage;

  return (
    <div className='flex flex-col gap-8'>
      <SearchForm key={query} action={searchPath(locale)} className='flex gap-2'>
        <input
          type='search'
          name='q'
          required
          maxLength={100}
          defaultValue={query}
          aria-label={t.inputLabel}
          placeholder={dictionary.common.header.searchPlaceholder}
          className={cn(
            'h-10 min-w-0 flex-1 rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-50 px-3 text-sm',
            focusRing
          )}
        />
        <button type='submit' className={buttonStyles()}>
          {t.submit}
        </button>
      </SearchForm>

      {!query ? (
        <Notice>{t.prompt}</Notice>
      ) : group ? (
        <OneGroup query={query} group={group} page={page} limit={limit} />
      ) : (
        <AllGroups query={query} />
      )}
    </div>
  );
}

async function AllGroups({ query }: { query: string }) {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  const t = dictionary.common.searchPage;
  const found = await Promise.all(
    SEARCH_GROUPS.map(async (group) => ({
      group,
      results: await searchGroup(group, {
        search: query,
        locale,
        t: dictionary,
        page: 1,
        limit: PREVIEW_SIZE
      })
    }))
  );
  const total = found.reduce((sum, item) => sum + (item.results?.total ?? 0), 0);
  // A group that failed stays, to say so: its matches are unknown, not absent.
  const shown = found.filter((item) => item.results?.total !== 0);

  if (!shown.length) return <Notice>{interpolate(t.empty, { query })}</Notice>;

  return (
    <>
      <p role='status' className='text-sm text-vsta-fg-700'>
        {interpolate(t.summary, { count: formatCount(total, locale), query })}
      </p>
      {shown.map(({ group, results }) => (
        <Group key={group} group={group} results={results}>
          {results && results.total > results.items.length && (
            <Link
              href={
                listPath(group, locale, query) ??
                `${searchPath(locale)}?${new URLSearchParams({ q: query, type: group })}`
              }
              className={cn(buttonStyles({ variant: 'link' }), 'w-fit')}
            >
              {interpolate(t.viewAll, { count: formatCount(results.total, locale) })}
              <Icons.arrowRight aria-hidden className='size-4' />
            </Link>
          )}
        </Group>
      ))}
    </>
  );
}

async function OneGroup({
  query,
  group,
  page,
  limit
}: {
  query: string;
  group: SearchGroup;
  page: number;
  limit: number;
}) {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  const t = dictionary.common.searchPage;
  const pager = dictionary.memberPage;
  const results = await searchGroup(group, { search: query, locale, t: dictionary, page, limit });
  const path = searchPath(locale);

  const href = (target: number, size: number = limit) => {
    const params = new URLSearchParams({ q: query, type: group });
    if (size !== SEARCH_PAGE_SIZES[0]) params.set('limit', String(size));
    if (target > 1) params.set('page', String(target));
    return `${path}?${params}`;
  };

  return (
    <>
      <Link
        href={`${path}?${new URLSearchParams({ q: query })}`}
        className={cn(buttonStyles({ variant: 'link' }), 'w-fit')}
      >
        {t.back}
      </Link>
      {results?.total === 0 ? (
        <Notice>{interpolate(t.empty, { query })}</Notice>
      ) : (
        <Group group={group} results={results}>
          {results && (
            <Pager
              page={page}
              limit={limit}
              total={results.total}
              count={results.items.length}
              sizes={SEARCH_PAGE_SIZES}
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
        </Group>
      )}
    </>
  );
}

async function Group({
  group,
  results,
  children
}: {
  group: SearchGroup;
  results: Results | null;
  children?: React.ReactNode;
}) {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  const t = dictionary.common.searchPage;
  const id = `search-${group}`;

  return (
    <section aria-labelledby={id} className='flex flex-col gap-3'>
      <h2 id={id} className='text-lg/[1.3] font-bold text-vsta-fg-950'>
        {t.groups[group]}
        {results && ` (${formatCount(results.total, locale)})`}
      </h2>
      {results ? (
        <ul className='flex flex-col gap-3'>
          {results.items.map((item) => (
            <Result key={item.id} result={item} />
          ))}
        </ul>
      ) : (
        <p className='text-sm text-vsta-fg-700'>{t.failed}</p>
      )}
      {children}
    </section>
  );
}

function Result({ result }: { result: SearchResult }) {
  return (
    <li className='relative flex flex-col gap-1 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 transition-colors hover:border-vsta-primary-400'>
      <h3 className='text-base/[1.4] font-bold break-words text-vsta-fg-950'>
        {/* The link covers the whole card. */}
        <Link
          href={result.href}
          className={cn('rounded-[4px] after:absolute after:inset-0', focusRing)}
        >
          {result.title}
        </Link>
      </h3>
      {result.meta && (
        <p className='text-[13px]/[1.5] break-words text-vsta-fg-700'>{result.meta}</p>
      )}
      {result.description && (
        <p className='line-clamp-2 text-sm/[1.6] break-words text-vsta-fg-700'>
          {result.description}
        </p>
      )}
    </li>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className='py-8 text-center text-sm text-vsta-fg-700'>{children}</p>;
}
