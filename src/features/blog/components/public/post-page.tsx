import Link from 'next/link';
import { ContentPage } from '@/features/landing/components/content-page';
import { focusRing } from '@/features/landing/components/primitives';
import { RichContent } from '@/features/landing/components/rich-content';
import type { MenuGroup } from '@/features/landing/constants/navigation';
import { formatDate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import type { BlogPost } from '../../api/types';
import { SCIENCE_ARTICLES_CATEGORY_ID } from '../../server';
import { PostCard } from './post-card';

/** One published post, in the frame of the section it belongs to. */
export async function PostPage({ post, section }: { post: BlogPost; section: MenuGroup }) {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  const { category } = post;
  const image = post.featuredImageUrl || post.coverImageUrl;
  const content = post.content[locale];
  const tags = post.tags[locale];

  return (
    <ContentPage
      section={section}
      page={{
        label: post.title[locale],
        href: `${section.href}/${post.slug[locale]}`
      }}
      article={{
        description: post.description[locale],
        updatedAt: post.updatedAt,
        cover: image ? { url: image, caption: '' } : undefined,
        meta: (
          <>
            <time dateTime={post.createdAt}>{formatDate(post.createdAt, locale)}</time>
            {category && (
              <>
                <span aria-hidden>·</span>
                <Link
                  href={
                    category.id === SCIENCE_ARTICLES_CATEGORY_ID
                      ? localePath(locale, 'science.articles')
                      : `${section.href}/${category.slug[locale]}`
                  }
                  className={cn(
                    'rounded-[4px] font-semibold text-vsta-primary-700 hover:underline',
                    focusRing
                  )}
                >
                  {category.name[locale]}
                </Link>
              </>
            )}
          </>
        )
      }}
    >
      {content ? <RichContent content={content} /> : null}

      {tags.length > 0 && (
        <ul aria-label={t.blog.tags} className='flex flex-wrap gap-2'>
          {tags.map((tag) => (
            <li key={tag}>
              <Link
                href={`${section.href}?${new URLSearchParams({ tag })}`}
                className={cn(
                  'flex min-h-8 items-center rounded-full bg-vsta-bg-200 px-4 text-[13px]/[1.5] font-medium text-vsta-fg-700 hover:bg-vsta-secondary-100',
                  focusRing
                )}
              >
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {post.relatedPosts.length > 0 && (
        <section className='flex flex-col gap-4 border-t border-vsta-bg-300 pt-6'>
          <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950'>{t.blog.related}</h2>
          <ul className='grid gap-4 sm:grid-cols-2'>
            {post.relatedPosts.map((related) => (
              <li key={related.id} className='grid'>
                <PostCard post={related} locale={locale} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </ContentPage>
  );
}
