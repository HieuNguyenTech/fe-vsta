'use client';

import { useCallback, useEffect, useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { GalleryLabels } from '@/features/gallery/components/gallery-lightbox';
import type { Video } from '../api/types';
import type { VideoType } from '../video-types';
import { parseVideoUrl } from '../video-url';
import { VideoThumbnail } from './video-thumbnail';

export type VideoLabels = Omit<GalleryLabels, 'photo'> & {
  video: string;
  openLink: string;
  types: Record<VideoType, string>;
  allTypes: string;
  typeFilter: string;
};

/** The video grid; a click plays the video on the page, with previous/next to browse the rest. */
export function VideoLightbox({ videos, labels }: { videos: Video[]; labels: VideoLabels }) {
  const [index, setIndex] = useState<number | null>(null);
  const count = videos.length;
  const current = index === null ? null : videos[index];
  const source = current ? parseVideoUrl(current.videoUrl) : null;

  const step = useCallback(
    (delta: number) =>
      setIndex((value) => (value === null ? value : (value + delta + count) % count)),
    [count]
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') step(1);
      if (event.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, step]);

  return (
    <>
      <ul className='grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3'>
        {videos.map((video, position) => (
          <li key={video.id}>
            <article className='flex flex-col gap-3'>
              <button
                type='button'
                onClick={() => setIndex(position)}
                aria-label={video.title}
                className='focus-visible:ring-vsta-primary-400 block w-full cursor-pointer rounded-xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'
              >
                <VideoThumbnail
                  url={video.videoUrl}
                  title={video.title}
                  duration={video.duration}
                />
              </button>
              <div className='space-y-1.5'>
                <p className='text-vsta-primary-700 text-sm font-medium'>
                  {labels.types[video.type]}
                </p>
                <h3 className='text-vsta-fg-950 text-lg/[1.35] font-bold'>{video.title}</h3>
                {video.description && (
                  <p className='text-vsta-fg-700 line-clamp-2 text-sm'>{video.description}</p>
                )}
              </div>
            </article>
          </li>
        ))}
      </ul>

      <Dialog open={index !== null} onOpenChange={(open) => !open && setIndex(null)}>
        <DialogContent
          showCloseButton={false}
          className='flex max-h-[95vh] w-full max-w-[calc(100%-1rem)] flex-col gap-3 bg-black/90 p-3 text-white ring-0 sm:max-w-5xl'
        >
          {current && source && (
            <>
              <DialogTitle className='sr-only'>{current.title}</DialogTitle>
              <DialogDescription className='sr-only'>{current.description}</DialogDescription>
              <div className='relative aspect-video w-full overflow-hidden rounded-md bg-black'>
                {source.kind === 'file' ? (
                  <video
                    key={current.id}
                    src={source.embedUrl}
                    controls
                    autoPlay
                    className='size-full'
                  />
                ) : source.embedUrl ? (
                  <iframe
                    key={current.id}
                    src={source.embedUrl}
                    title={current.title}
                    allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
                    allowFullScreen
                    referrerPolicy='strict-origin-when-cross-origin'
                    className='size-full border-0'
                  />
                ) : (
                  <div className='flex size-full items-center justify-center'>
                    <Button
                      render={<a href={current.videoUrl} target='_blank' rel='noreferrer' />}
                      nativeButton={false}
                    >
                      {labels.openLink}
                    </Button>
                  </div>
                )}
              </div>
              <div className='flex items-start justify-between gap-4 px-1'>
                <div className='min-w-0 space-y-1'>
                  <p className='text-xs font-semibold text-white/60 uppercase'>
                    {labels.types[current.type]}
                  </p>
                  <p className='font-medium'>{current.title}</p>
                  {current.description && (
                    <p className='max-h-24 overflow-y-auto text-sm text-white/70'>
                      {current.description}
                    </p>
                  )}
                </div>
                <p className='shrink-0 text-sm text-white/70 tabular-nums'>
                  {(index ?? 0) + 1} / {count}
                </p>
              </div>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                aria-label={labels.close}
                onClick={() => setIndex(null)}
                className='absolute top-2 right-2 text-white hover:bg-white/20 hover:text-white'
              >
                <Icons.close className='h-5 w-5' />
              </Button>
              {count > 1 && (
                <>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    aria-label={labels.previous}
                    onClick={() => step(-1)}
                    className='absolute top-[30%] left-2 size-10 rounded-full bg-black/50 text-white hover:bg-white/30 hover:text-white'
                  >
                    <Icons.chevronLeft className='h-6 w-6' />
                  </Button>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    aria-label={labels.next}
                    onClick={() => step(1)}
                    className='absolute top-[30%] right-2 size-10 rounded-full bg-black/50 text-white hover:bg-white/30 hover:text-white'
                  >
                    <Icons.chevronRight className='h-6 w-6' />
                  </Button>
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
