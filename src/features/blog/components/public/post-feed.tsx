import Link from 'next/link';
import { Icons } from '@/components/icons';
import { buttonStyles, focusRing } from '@/features/landing/components/primitives';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { pageWindow } from '@/components/pager/pager';
import type { BlogCategory } from '../../api/types';
import { getPublicCategories, getPublishedPosts } from '../../server';
import { PostCard } from './post-card';

export type FeedSearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** What the URL asks for. An unusable page number falls back to the first page. */
function readFeedQuery(searchParams: FeedSearchParams) {
  const page = Number(first(searchParams.page));
  return {
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    tag: first(searchParams.tag)?.trim().slice(0, 100) || undefined
  };
}

type FeedQuery = Partial<ReturnType<typeof readFeedQuery>>;

function feedHref(path: string, { page, tag }: FeedQuery) {
  const params = new URLSearchParams();
  if (tag) params.set('tag', tag);
  if (page && page > 1) params.set('page', String(page));
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

async function load(query: ReturnType<typeof readFeedQuery>, categoryId?: string) {
  try {
    const categories = await getPublicCategories();
    const { data, meta } = await getPublishedPosts({ ...query, categoryId });
    return { categories, posts: data, totalPages: meta.totalPages };
  } catch (error) {
    // The rest of the page still works without the posts.
    console.error(error);
    return null;
  }
}

/** Published posts, newest first, with filters and paging held in the URL. */
export async function PostFeed({
  path,
  searchParams,
  category,
  filters = false,
  narrow = false
}: {
  /** The page showing the feed. */
  path: string;
  searchParams: FeedSearchParams;
  /** Limits the feed to one category. */
  category?: BlogCategory;
  /** Shows the links to every category's own page. */
  filters?: boolean;
  /** For a column beside a sidebar. */
  narrow?: boolean;
}) {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  const text = t.blog;
  const query = readFeedQuery(searchParams);
  const feed = await load(query, category?.id);

  if (!feed) return <Notice>{text.unavailable}</Notice>;

  const { categories, posts, totalPages } = feed;
  const newsPath = localePath(locale, 'news');
  const links = [
    { href: newsPath, name: text.all },
    ...categories.map((item) => ({
      href: `${newsPath}/${item.slug[locale]}`,
      name: item.name[locale]
    }))
  ];

  return (
    <div className='flex flex-col gap-6'>
      {filters && categories.length > 0 && (
        <nav aria-label={text.categories}>
          <ul className='flex flex-wrap gap-2'>
            {links.map(({ href, name }) => {
              const active = href === path;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-8 items-center rounded-full px-4 text-[13px]/[1.5] font-medium transition-colors',
                      active
                        ? 'bg-vsta-primary-500 text-vsta-bg-50'
                        : 'bg-vsta-bg-200 text-vsta-fg-700 hover:bg-vsta-secondary-100',
                      focusRing
                    )}
                  >
                    {name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {query.tag && (
        <p className='flex flex-wrap items-center gap-3 text-sm/[1.6] text-vsta-fg-800'>
          {interpolate(text.taggedWith, { tag: query.tag })}
          <Link href={path} className={cn(buttonStyles({ variant: 'link' }), 'h-auto')}>
            {text.clearTag}
          </Link>
        </p>
      )}

      {posts.length === 0 ? (
        <Notice>
          {text.empty}
          {query.page > 1 && (
            <Link
              href={feedHref(path, { tag: query.tag })}
              className={buttonStyles({ variant: 'link' })}
            >
              {text.firstPage}
            </Link>
          )}
        </Notice>
      ) : (
        <ul className={cn('grid gap-4 sm:grid-cols-2 lg:gap-6', !narrow && 'lg:grid-cols-3')}>
          {posts.map((post) => (
            <li key={post.id} className='grid'>
              <PostCard
                post={post}
                locale={locale}
                category={
                  category
                    ? undefined
                    : categories.find((item) => item.id === post.categoryId)?.name[locale]
                }
              />
            </li>
          ))}
        </ul>
      )}

      {posts.length > 0 && totalPages > 1 && (
        <nav
          aria-label={text.pagination}
          className='flex flex-wrap items-center justify-center gap-2'
        >
          {query.page > 1 && (
            <Link
              href={feedHref(path, { ...query, page: query.page - 1 })}
              rel='prev'
              className={buttonStyles({ variant: 'link' })}
            >
              <Icons.chevronLeft aria-hidden className='size-4' />
              {text.newer}
            </Link>
          )}
          <ol className='flex items-center gap-1' aria-label={text.pagination}>
            {pageWindow(query.page, totalPages).map((page, index) =>
              page === null ? (
                <li key={`gap-${index}`} aria-hidden className='px-2 text-vsta-fg-700'>
                  …
                </li>
              ) : (
                <li key={page}>
                  <Link
                    href={feedHref(path, { ...query, page })}
                    aria-current={page === query.page ? 'page' : undefined}
                    aria-label={interpolate(text.pageOf, { page, total: totalPages })}
                    className={cn(
                      'inline-flex size-9 items-center justify-center rounded-[6px] border text-sm font-medium',
                      page === query.page
                        ? 'border-vsta-bg-300 bg-white text-vsta-fg-950 shadow-xs'
                        : 'border-transparent text-vsta-fg-800 hover:bg-vsta-bg-200',
                      focusRing
                    )}
                  >
                    {page}
                  </Link>
                </li>
              )
            )}
          </ol>
          <span className='text-sm/[1.6] text-vsta-fg-700'>
            {interpolate(text.pageOf, { page: query.page, total: totalPages })}
          </span>
          {query.page < totalPages && (
            <Link
              href={feedHref(path, { ...query, page: query.page + 1 })}
              rel='next'
              className={buttonStyles({ variant: 'link' })}
            >
              {text.older}
              <Icons.chevronRight aria-hidden className='size-4' />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className='flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-[12px] border border-dashed border-vsta-bg-400 bg-vsta-bg-100 p-8 text-center text-[15px]/[1.6] text-vsta-fg-700'>
      <Icons.post aria-hidden stroke={1.25} className='size-10 text-vsta-primary-400' />
      {children}
    </div>
  );
}
