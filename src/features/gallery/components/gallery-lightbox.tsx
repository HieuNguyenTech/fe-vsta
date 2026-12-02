'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { GalleryImage } from '../api/types';

export type GalleryLabels = {
  previous: string;
  next: string;
  close: string;
  photo: string;
};

/** The photo grid; a click opens the photo large, with previous/next to browse the rest. */
export function GalleryLightbox({
  images,
  labels
}: {
  images: GalleryImage[];
  labels: GalleryLabels;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const count = images.length;
  const current = index === null ? null : images[index];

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

  // Warm the neighbours, so next/previous show at once.
  useEffect(() => {
    if (index === null || count < 2) return;
    for (const delta of [1, -1]) {
      const preload = new window.Image();
      preload.src = images[(index + delta + count) % count].imageUrl;
    }
  }, [index, count, images]);

  return (
    <>
      <ul className='grid grid-cols-2 gap-4 md:grid-cols-3'>
        {images.map((image, position) => (
          <li key={image.id}>
            <figure className='overflow-hidden rounded-lg border'>
              <button
                type='button'
                onClick={() => setIndex(position)}
                aria-label={image.title || `${labels.photo} ${position + 1}`}
                className='bg-muted focus-visible:ring-ring relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden focus-visible:ring-2 focus-visible:outline-none'
              >
                <Image
                  src={image.imageUrl}
                  alt={image.title}
                  fill
                  sizes='(min-width: 768px) 33vw, 50vw'
                  loading='lazy'
                  className='object-cover transition-transform duration-300 hover:scale-105'
                />
              </button>
              {(image.title || image.description) && (
                <figcaption className='space-y-1 p-3 text-sm'>
                  {image.title && <p className='font-medium'>{image.title}</p>}
                  {image.description && (
                    <p className='text-muted-foreground line-clamp-3'>{image.description}</p>
                  )}
                </figcaption>
              )}
            </figure>
          </li>
        ))}
      </ul>

      <Dialog open={index !== null} onOpenChange={(open) => !open && setIndex(null)}>
        <DialogContent
          showCloseButton={false}
          className='flex max-h-[95vh] w-full max-w-[calc(100%-1rem)] flex-col gap-3 bg-black/90 p-3 text-white ring-0 sm:max-w-5xl'
        >
          {current && (
            <>
              <DialogTitle className='sr-only'>
                {current.title || `${labels.photo} ${(index ?? 0) + 1}`}
              </DialogTitle>
              <DialogDescription className='sr-only'>{current.description}</DialogDescription>
              <div className='relative h-[70vh] w-full'>
                <Image
                  key={current.id}
                  src={current.imageUrl}
                  alt={current.title}
                  fill
                  sizes='100vw'
                  className='object-contain'
                  priority
                />
              </div>
              <div className='flex items-start justify-between gap-4 px-1'>
                <div className='min-w-0 space-y-1'>
                  {current.title && <p className='font-medium'>{current.title}</p>}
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
                    className='absolute top-[40%] left-2 size-10 rounded-full bg-black/50 text-white hover:bg-white/30 hover:text-white'
                  >
                    <Icons.chevronLeft className='h-6 w-6' />
                  </Button>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    aria-label={labels.next}
                    onClick={() => step(1)}
                    className='absolute top-[40%] right-2 size-10 rounded-full bg-black/50 text-white hover:bg-white/30 hover:text-white'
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
