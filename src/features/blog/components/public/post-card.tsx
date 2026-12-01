import Image from 'next/image';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { focusRing } from '@/features/landing/components/primitives';
import type { Locale } from '@/i18n/config';
import { formatDate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { cn } from '@/lib/utils';
import type { BlogPostSummary } from '../../api/types';

export function PostCard({
  post,
  locale,
  category
}: {
  post: BlogPostSummary;
  locale: Locale;
  /** Name of the post's category, when it is worth showing. */
  category?: string;
}) {
  const image = post.coverImageUrl || post.featuredImageUrl;

  return (
    <article className='group relative flex flex-col overflow-hidden rounded-[12px] border border-vsta-bg-300 bg-white transition hover:border-vsta-primary-400 hover:shadow-lg hover:shadow-vsta-primary-900/10'>
      {image ? (
        // Uploaded to the backend, whose host differs between environments.
        <Image
          src={image}
          alt=''
          width={640}
          height={360}
          unoptimized
          className='aspect-video w-full bg-vsta-bg-200 object-cover'
        />
      ) : (
        <span className='flex aspect-video w-full items-center justify-center bg-vsta-secondary-100'>
          <Icons.sprout aria-hidden stroke={1.25} className='size-12 text-vsta-primary-400' />
        </span>
      )}
      <div className='flex flex-1 flex-col gap-2 p-4'>
        <p className='flex flex-wrap gap-x-2 text-[13px]/[1.5] font-medium text-vsta-primary-700'>
          <time dateTime={post.createdAt}>{formatDate(post.createdAt, locale)}</time>
          {category && (
            <>
              <span aria-hidden>·</span>
              <span>{category}</span>
            </>
          )}
        </p>
        <h3 className='text-base/[1.4] font-bold break-words text-vsta-fg-950'>
          {/* The link covers the whole card. */}
          <Link
            href={`${localePath(locale, 'news')}/${post.slug[locale]}`}
            className={cn(
              'line-clamp-3 rounded-[4px] group-hover:text-vsta-primary-700 after:absolute after:inset-0',
              focusRing
            )}
          >
            {post.title[locale]}
          </Link>
        </h3>
        {post.description[locale] && (
          <p className='line-clamp-3 text-sm/[1.6] break-words text-vsta-fg-700'>
            {post.description[locale]}
          </p>
        )}
      </div>
    </article>
  );
}
