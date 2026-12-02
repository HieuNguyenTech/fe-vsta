import { Pager } from '@/components/pager/pager';
import { GALLERY_PAGE_SIZE, GALLERY_PAGE_SIZES, paginate } from '@/features/gallery/pagination';
import { getDictionary } from '@/i18n/server';
import { VIDEO_TYPES, type VideoType } from '../video-types';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { getPublicVideos } from '../server';
import { VideoLightbox, type VideoLabels } from './video-lightbox';

export async function PublicVideos({
  emptyText,
  labels,
  page: requestedPage,
  limit,
  type,
  path
}: {
  emptyText: string;
  labels: VideoLabels;
  page: number;
  limit: number;
  /** Only the videos of this type; all of them without it. */
  type?: VideoType;
  /** Address of the video page, which the page links are built on. */
  path: string;
}) {
  const [all, { memberPage: t }] = await Promise.all([getPublicVideos(), getDictionary()]);
  if (all.length === 0) {
    return <p className='text-muted-foreground py-8 text-center text-sm'>{emptyText}</p>;
  }

  const videos = type ? all.filter((video) => video.type === type) : all;
  // Only the types that have a video are offered as a filter.
  const present = VIDEO_TYPES.filter((item) => all.some((video) => video.type === item));
  const { page, items } = paginate(videos, requestedPage, limit);
  const href = (target: number, size = limit, kind = type) => {
    const query = new URLSearchParams();
    if (kind) query.set('type', kind);
    if (size !== GALLERY_PAGE_SIZE) query.set('limit', String(size));
    if (target > 1) query.set('page', String(target));
    const text = query.toString();
    return text ? `${path}?${text}` : path;
  };

  return (
    <div className='flex flex-col gap-5'>
      {present.length > 1 && (
        <nav aria-label={labels.typeFilter} className='flex flex-wrap gap-2'>
          {[undefined, ...present].map((item) => (
            <Link
              key={item ?? 'all'}
              href={href(1, limit, item)}
              aria-current={item === type ? 'true' : undefined}
              className={cn(
                'rounded-full border px-4 py-1.5 text-[13px] font-semibold',
                item === type
                  ? 'border-vsta-primary-700 bg-vsta-primary-700 text-white'
                  : 'border-vsta-bg-300 bg-vsta-bg-50 text-vsta-fg-900 hover:bg-vsta-bg-200'
              )}
            >
              {item ? labels.types[item] : labels.allTypes}
            </Link>
          ))}
        </nav>
      )}
      {videos.length === 0 ? (
        <p className='text-muted-foreground py-8 text-center text-sm'>{emptyText}</p>
      ) : (
        <VideoLightbox videos={items} labels={labels} />
      )}
      {videos.length > 0 && (
        <Pager
          page={page}
          limit={limit}
          total={videos.length}
          count={items.length}
          sizes={GALLERY_PAGE_SIZES}
          pageHref={href}
          sizeHref={(size) => href(1, size)}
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
