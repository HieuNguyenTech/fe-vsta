'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import type { Logo } from '@/features/logos/api/types';
import { cn } from '@/lib/utils';
import { focusRing } from './primitives';

export function LinkPortalsCarousel({ items }: { items: Logo[] }) {
  const viewportRef = useRef<HTMLUListElement>(null);
  const scroll = (direction: -1 | 1) => {
    viewportRef.current?.scrollBy({
      left: direction * viewportRef.current.clientWidth,
      behavior: 'smooth'
    });
  };

  return (
    <div className='relative'>
      <Button
        type='button'
        variant='outline'
        size='icon'
        aria-label='Liên kết trước'
        className='absolute top-1/2 left-0 z-10 -translate-y-1/2 rounded-full bg-vsta-bg-50 shadow-md'
        onClick={() => scroll(-1)}
      >
        <Icons.chevronLeft data-icon='inline-start' />
      </Button>
      <ul
        ref={viewportRef}
        className='flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-10 pb-3 lg:gap-6'
      >
        {items.map((logo) => (
          <li
            key={logo.id}
            className='w-[70%] shrink-0 snap-start sm:w-[40%] md:w-[30%] lg:w-[calc((100%-7.5rem)/6)]'
          >
            <a
              href={logo.linkUrl ?? undefined}
              target='_blank'
              rel='noreferrer'
              className={cn(
                'group flex h-full flex-col items-center gap-4 rounded-[12px] border border-vsta-bg-300 bg-vsta-bg-50 p-5 text-center shadow-sm transition-shadow hover:shadow-md',
                focusRing
              )}
            >
              <Image
                src={logo.imageUrl}
                alt=''
                width={240}
                height={160}
                loading='lazy'
                className='h-24 w-full object-contain'
              />
              <span className='text-base/[1.4] font-medium text-vsta-fg-950 group-hover:text-vsta-primary-600'>
                {logo.name}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <Button
        type='button'
        variant='outline'
        size='icon'
        aria-label='Liên kết tiếp theo'
        className='absolute top-1/2 right-0 z-10 -translate-y-1/2 rounded-full bg-vsta-bg-50 shadow-md'
        onClick={() => scroll(1)}
      >
        <Icons.chevronRight data-icon='inline-end' />
      </Button>
    </div>
  );
}
