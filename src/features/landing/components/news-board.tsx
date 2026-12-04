import Image from 'next/image';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import type { BlogPostSummary } from '@/features/blog/api/types';
import { getPublicCategories, getPublishedPosts } from '@/features/blog/server';
import type { Locale } from '@/i18n/config';
import { formatDate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { NewsTabs } from './news-tabs';
import {
  Badge,
  buttonStyles,
  containerClass,
  Eyebrow,
  focusRing,
  SectionHeading
} from './primitives';

const MAX_TABS = 3;
/** The lead article of a tab, then the rows under it. */
const POSTS_PER_TAB = 5;
const QUICK_NEWS = 5;

/** `null` when the backend cannot answer, so the rest of the home page still works. */
async function readPosts(categoryId?: string) {
  try {
    return (await getPublishedPosts({ page: 1, categoryId })).data;
  } catch (error) {
    console.error(error);
    return null;
  }
}

async function readCategories() {
  try {
    return await getPublicCategories();
  } catch (error) {
    console.error(error);
    return null;
  }
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className='flex min-h-32 items-center justify-center rounded-[8px] border border-dashed border-vsta-bg-400 bg-vsta-bg-100 p-6 text-center text-[15px]/[1.6] text-vsta-fg-700'>
      {children}
    </p>
  );
}

function NewsPanel({
  posts,
  category,
  locale,
  readMore
}: {
  posts: BlogPostSummary[];
  category: string;
  locale: Locale;
  readMore: string;
}) {
  const [lead, ...rows] = posts;
  const image = lead.coverImageUrl || lead.featuredImageUrl;
  const href = (post: BlogPostSummary) => `${localePath(locale, 'news')}/${post.slug[locale]}`;

  return (
    <>
      <article className='flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-6'>
        <div className='relative h-[216px] shrink-0 overflow-hidden rounded-[6px] bg-vsta-secondary-100 lg:h-[200px] lg:w-[300px]'>
          {image ? (
            // Uploaded to the backend, whose host differs between environments.
            <Image src={image} alt='' fill unoptimized className='object-cover' />
          ) : (
            <span className='flex size-full items-center justify-center'>
              <Icons.sprout aria-hidden stroke={1.25} className='size-12 text-vsta-primary-400' />
            </span>
          )}
          <div className='absolute top-3 left-3'>
            <Badge variant='dark'>{category}</Badge>
          </div>
        </div>
        <div className='flex min-w-0 flex-1 flex-col gap-3 lg:gap-2'>
          <time dateTime={lead.createdAt} className='text-[13px]/[1.5] text-vsta-fg-700'>
            {formatDate(lead.createdAt, locale)}
          </time>
          <h3 className='text-lg/[1.35] font-bold break-words text-vsta-fg-950'>
            {lead.title[locale]}
          </h3>
          <p className='line-clamp-3 text-sm/[1.6] break-words text-vsta-fg-700'>
            {lead.description[locale]}
          </p>
          <Link href={href(lead)} className={cn(buttonStyles({ variant: 'link' }), 'w-fit')}>
            {readMore}
            <Icons.arrowRight className='size-4' />
          </Link>
        </div>
      </article>
      <ul>
        {rows.map((post, index) => (
          // Only the first three rows are shown on mobile.
          <li
            key={post.id}
            className={cn(
              'border-t border-vsta-bg-300 lg:border-vsta-bg-200',
              index > 2 && 'max-lg:hidden'
            )}
          >
            <Link
              href={href(post)}
              className={cn('group flex flex-col gap-1 py-3 lg:flex-row lg:gap-4', focusRing)}
            >
              <time
                dateTime={post.createdAt}
                className='shrink-0 text-[13px]/[1.5] font-medium text-vsta-primary-700 lg:w-[88px]'
              >
                {formatDate(post.createdAt, locale)}
              </time>
              <span className='text-sm/[1.6] text-vsta-fg-900 group-hover:text-vsta-primary-600 lg:text-[15px]/[1.6]'>
                {post.title[locale]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export async function NewsBoard() {
  const [locale, t, categories, latest] = await Promise.all([
    getLocale(),
    getDictionary(),
    readCategories(),
    readPosts()
  ]);
  const news = t.home.news;
  const tabs = await Promise.all(
    (categories ?? []).slice(0, MAX_TABS).map(async (category) => {
      const posts = (await readPosts(category.id))?.slice(0, POSTS_PER_TAB);
      const name = category.name[locale];
      return {
        id: category.id,
        label: name,
        content: posts?.length ? (
          <NewsPanel posts={posts} category={name} locale={locale} readMore={news.readMore} />
        ) : (
          <Empty>{posts ? news.empty : news.unavailable}</Empty>
        )
      };
    })
  );
  const quick = latest?.slice(0, QUICK_NEWS) ?? [];

  return (
    <section
      id='tin-tuc'
      className='scroll-mt-[74px] bg-vsta-bg-200 py-14 lg:border-y lg:border-vsta-bg-300'
    >
      <div className={cn(containerClass, 'flex flex-col gap-6 lg:gap-8')}>
        <SectionHeading
          eyebrow={news.eyebrow}
          title={news.title}
          description={news.description}
          linkLabel={t.common.viewAll}
          linkHref={localePath(locale, 'news')}
        />
        <div className='grid gap-6 lg:grid-cols-[minmax(0,822fr)_minmax(0,354fr)]'>
          {tabs.length ? (
            <NewsTabs tabs={tabs} />
          ) : (
            <Empty>{categories ? news.empty : news.unavailable}</Empty>
          )}
          <aside className='rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-6 max-lg:hidden'>
            <h3 className='pb-3'>
              <Eyebrow>{news.quickTitle}</Eyebrow>
            </h3>
            {quick.length === 0 && (
              <p className='border-t border-vsta-bg-200 py-3 text-sm/[1.6] text-vsta-fg-700'>
                {latest ? news.empty : news.unavailable}
              </p>
            )}
            <ul>
              {quick.map((post) => (
                <li key={post.id} className='border-t border-vsta-bg-200'>
                  <Link
                    href={`${localePath(locale, 'news')}/${post.slug[locale]}`}
                    className={cn('group flex flex-col gap-1 py-3', focusRing)}
                  >
                    <time
                      dateTime={post.createdAt}
                      className='text-[13px]/[1.5] font-medium text-vsta-primary-700'
                    >
                      {formatDate(post.createdAt, locale)}
                    </time>
                    <span className='text-sm/[1.6] text-vsta-fg-900 group-hover:text-vsta-primary-600'>
                      {post.title[locale]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>
        <Link
          href={localePath(locale, 'news')}
          className={cn(buttonStyles({ variant: 'link' }), 'w-fit lg:hidden')}
        >
          {news.viewAllNews}
          <Icons.arrowRight className='size-4' />
        </Link>
      </div>
    </section>
  );
}
