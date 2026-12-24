'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi
} from '@/components/ui/carousel';
import type { Logo } from '@/features/logos/api/types';
import { cn } from '@/lib/utils';
import { focusRing } from './primitives';

export function LinkPortalsCarousel({ items }: { items: Logo[] }) {
  const [api, setApi] = useState<CarouselApi>();

  useEffect(() => {
    if (!api) return;
    const timer = window.setInterval(() => {
      const snapCount = api.scrollSnapList().length;
      const nextSnap = (api.selectedScrollSnap() + 1) % snapCount;
      api.scrollTo(nextSnap);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [api]);

  return (
    <Carousel opts={{ loop: true, align: 'start' }} setApi={setApi} className='px-10'>
      <CarouselContent className='items-stretch'>
        {[...items, ...items].map((logo, index) => (
          <CarouselItem
            key={`${logo.id}-${index}`}
            aria-hidden={index >= items.length || undefined}
            className='basis-[70%] sm:basis-[40%] md:basis-[30%] lg:basis-[16.666%]'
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
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselPrevious className='left-0' aria-label='Liên kết trước' />
      <CarouselNext className='right-0' aria-label='Liên kết tiếp theo' />
    </Carousel>
  );
}
