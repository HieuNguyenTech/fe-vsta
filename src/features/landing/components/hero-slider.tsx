'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { interpolate } from '@/i18n/format';
import { useI18n } from '@/i18n/provider';
import { localePath } from '@/i18n/routes';
import { cn } from '@/lib/utils';
import { getBanners } from '@/features/banners/api/service';
import type { Banner, BannerButton } from '@/features/banners/api/types';
import { buttonStyles, focusRing, Responsive } from './primitives';

const AUTOPLAY_MS = 5000;
const SWIPE_PX = 40;

const SLIDES = [
  {
    id: 'database',
    contentId: 'database',
    image: '/landing/hero-1.svg',
    primary: 'varieties',
    secondary: 'about'
  },
  {
    id: 'legal',
    contentId: 'legal',
    image: '/landing/hero-2.svg',
    primary: 'legal.library',
    secondary: 'legal.selfDeclaration'
  },
  {
    id: 'community',
    contentId: 'community',
    image: '/landing/hero-3.svg',
    primary: 'members.directory',
    secondary: 'members.join'
  }
] as const;

const arrowClass = cn(
  'absolute top-1/2 flex size-[52px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/50 bg-black/45 text-vsta-bg-50 transition-colors hover:bg-black/65 max-lg:hidden',
  focusRing
);

/** The text of the slide on screen comes in line by line; the delay is set on each line. */
const enterClass =
  'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-10 motion-safe:fill-mode-both motion-safe:duration-700 motion-safe:ease-out';

const SCROLL_MS = 900;

/**
 * Glides to the section a link points at. Animated here because the browser's own smooth
 * scrolling is switched off by some system settings.
 */
function glideTo(event: React.MouseEvent<HTMLAnchorElement>) {
  const target = document.querySelector<HTMLElement>(event.currentTarget.hash);
  if (!target) return;
  event.preventDefault();

  const from = window.scrollY;
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const distance = target.getBoundingClientRect().top - margin;
  let frame = 0;
  let start: number | undefined;
  // Whoever scrolls by hand takes over.
  const stop = () => cancelAnimationFrame(frame);
  window.addEventListener('wheel', stop, { once: true, passive: true });
  window.addEventListener('touchstart', stop, { once: true, passive: true });

  const tick = (now: number) => {
    start ??= now;
    const progress = Math.min((now - start) / SCROLL_MS, 1);
    const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
    window.scrollTo({ top: from + distance * eased, behavior: 'instant' });
    if (progress < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

const hasContent = (slide: {
  label: string;
  title: string;
  description: string;
  primary: object | null;
  secondary: object | null;
}) => !!(slide.label || slide.title || slide.description || slide.primary || slide.secondary);

const pad = (value: number) => String(value).padStart(2, '0');

export function HeroSlider({ initialBanners }: { initialBanners?: Banner[] }) {
  const {
    locale,
    t: {
      home: { hero: t }
    }
  } = useI18n();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef<number | null>(null);
  const banners = useQuery({
    queryKey: ['landing', 'banners'],
    queryFn: getBanners,
    initialData: initialBanners
  });
  const defaultSlide = ({ id, contentId, image, primary, secondary }: (typeof SLIDES)[number]) => {
    const content = t.slides[contentId];
    return {
      id: id as string,
      image: image as string,
      label: content.label as string,
      title: content.title as string,
      description: content.description as string,
      shortDescription: content.shortDescription as string,
      primary: { text: content.primary as string, href: localePath(locale, primary) },
      secondary: { text: content.secondary as string, href: localePath(locale, secondary) }
    };
  };
  const button = (value?: BannerButton) => {
    const text = value?.text?.[locale];
    const href = value?.url?.[locale];
    return text && href ? { text, href } : null;
  };
  const slides = banners.data?.length
    ? banners.data.map((banner) => {
        // Only what was written for the banner is shown: an empty part is hidden.
        const description = banner.description?.[locale] ?? '';
        return {
          id: banner.id,
          image: banner.imageUrl,
          label: banner.label?.[locale] ?? '',
          title: banner.title?.[locale] ?? '',
          description,
          shortDescription: description,
          primary: button(banner.primaryButton),
          secondary: button(banner.secondaryButton)
        };
      })
    : SLIDES.map(defaultSlide);

  const go = (step: number) =>
    setActive((current) => (current + step + slides.length) % slides.length);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setActive((active + 1) % slides.length), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [active, paused, slides.length]);

  return (
    <section
      aria-roledescription='carousel'
      aria-label={t.label}
      className='relative h-[580px] touch-pan-y overflow-hidden bg-vsta-primary-900 lg:h-[calc(100vh-153px)]'
    >
      <div
        className='absolute inset-0'
        // Mouse only: a tap must not leave autoplay paused on touch screens.
        onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onFocus={(e) => e.target.matches(':focus-visible') && setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={(e) => {
          touchStart.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchStart.current === null) return;
          const distance = e.changedTouches[0].clientX - touchStart.current;
          if (Math.abs(distance) > SWIPE_PX) go(distance < 0 ? 1 : -1);
          touchStart.current = null;
        }}
      >
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            role='group'
            aria-roledescription='slide'
            aria-label={`${index + 1} / ${slides.length}`}
            inert={index !== active}
            className={cn(
              'absolute inset-0 transition-opacity duration-1000 ease-out',
              index === active ? 'opacity-100' : 'opacity-0'
            )}
          >
            <Image
              src={slide.image}
              alt=''
              fill
              sizes='100vw'
              loading={index === 0 ? 'eager' : 'lazy'}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              // Zooms in slowly while the slide is on screen.
              className={cn(
                'object-cover saturate-[1.25] contrast-[1.05] motion-safe:transition-transform motion-safe:ease-out',
                index === active
                  ? 'scale-110 motion-safe:duration-[6000ms]'
                  : 'motion-safe:duration-1000',
                'motion-reduce:scale-100'
              )}
            />
            {hasContent(slide) && (
              <>
                {/* Kept light so the photo shows its colours; dark only behind the text. */}
                <div className='absolute inset-0 bg-[linear-gradient(90deg,rgba(0,22,6,0.8)_0%,rgba(0,22,6,0.35)_45%,rgba(0,22,6,0)_75%)] max-lg:hidden' />
                <div className='absolute inset-0 bg-[linear-gradient(180deg,rgba(0,22,6,0)_0%,rgba(0,22,6,0.45)_45%,rgba(0,22,6,0.85)_100%)] lg:bg-[linear-gradient(180deg,rgba(0,22,6,0)_50%,rgba(0,22,6,0.5)_100%)]' />
                <div className='relative mx-auto flex h-full w-full max-w-[1392px] flex-col justify-end gap-4 px-4 pb-[120px] lg:justify-center lg:gap-6 lg:px-24 lg:pb-0'>
                  {slide.label && (
                    <p
                      className={cn(
                        'flex w-fit items-center gap-2 rounded-full border border-white/25 bg-[rgba(0,22,6,0.3)] px-3 py-1.5 lg:px-3.5',
                        index === active && [enterClass, 'motion-safe:delay-150']
                      )}
                    >
                      <span className='size-2 rounded-full bg-vsta-accent-500' />
                      <span className='text-xs/[1.4] font-semibold tracking-[2px] text-vsta-accent-400 uppercase'>
                        {slide.label}
                      </span>
                    </p>
                  )}
                  {slide.title && (
                    <h2
                      className={cn(
                        'max-w-[760px] text-[30px]/[1.2] font-bold text-vsta-bg-50 lg:text-[46px]/[1.15] lg:whitespace-pre-line',
                        index === active && [enterClass, 'motion-safe:delay-300']
                      )}
                    >
                      {slide.title}
                    </h2>
                  )}
                  {slide.description && (
                    <p
                      className={cn(
                        'max-w-[640px] text-[15px]/[1.6] text-vsta-bg-200 lg:text-base/[1.6]',
                        index === active && [enterClass, 'motion-safe:delay-500']
                      )}
                    >
                      <Responsive full={slide.description} short={slide.shortDescription} />
                    </p>
                  )}
                  <div
                    className={cn(
                      'flex gap-3',
                      index === active && [enterClass, 'motion-safe:delay-700']
                    )}
                  >
                    {slide.primary && (
                      <Link
                        href={slide.primary.href}
                        className={cn(
                          buttonStyles({ variant: 'accent', size: 'lg' }),
                          'max-lg:w-full'
                        )}
                      >
                        {slide.primary.text}
                        <Icons.arrowRight className='size-4' />
                      </Link>
                    )}
                    {slide.secondary && (
                      <Link
                        href={slide.secondary.href}
                        className={cn(
                          buttonStyles({ variant: 'outlineLight', size: 'lg' }),
                          'max-lg:hidden'
                        )}
                      >
                        {slide.secondary.text}
                        <Icons.arrowRight className='size-4' />
                      </Link>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        ))}

        <div className='pointer-events-none absolute inset-x-0 bottom-[60px] mx-auto flex w-full max-w-[1392px] px-4 lg:bottom-9 lg:px-24'>
          <div className='pointer-events-auto flex items-center gap-1.5 rounded-full bg-black/45 px-3 lg:gap-2'>
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type='button'
                aria-label={interpolate(t.goToSlide, { index: index + 1 })}
                aria-current={index === active}
                onClick={() => setActive(index)}
                className={cn('cursor-pointer py-2', focusRing)}
              >
                <span
                  className={cn(
                    'block h-1 rounded-full transition-all',
                    index === active ? 'w-7 bg-vsta-accent-500 lg:w-10' : 'w-3.5 bg-white/60 lg:w-5'
                  )}
                />
              </button>
            ))}
            <span className='text-[13px]/[1.5] font-medium text-vsta-bg-100 lg:text-sm/[1.4] lg:font-semibold'>
              {pad(active + 1)} / {pad(slides.length)}
            </span>
          </div>
        </div>

        <button
          type='button'
          aria-label={t.previous}
          onClick={() => go(-1)}
          className={cn(arrowClass, 'left-8')}
        >
          <Icons.chevronLeft className='size-5' />
        </button>
        <button
          type='button'
          aria-label={t.next}
          onClick={() => go(1)}
          className={cn(arrowClass, 'right-8')}
        >
          <Icons.chevronRight className='size-5' />
        </button>
        <a
          href='#thong-ke'
          onClick={glideTo}
          className={cn(
            'absolute bottom-[18px] left-1/2 flex w-[120px] -translate-x-1/2 flex-col items-center gap-1.5 rounded-[6px] text-[13px]/[1.5] font-medium text-vsta-bg-100 [text-shadow:0_1px_4px_rgb(0_0_0/0.9)] max-lg:hidden',
            focusRing
          )}
        >
          <span className='flex size-9 animate-bounce items-center justify-center rounded-full border border-white/50 bg-black/45'>
            <Icons.arrowDown className='size-4' />
          </span>
          {t.scrollDown}
        </a>
      </div>
    </section>
  );
}
