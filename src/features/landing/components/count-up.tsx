'use client';

import { useEffect, useRef } from 'react';
import { formatCount } from '@/i18n/format';
import type { Locale } from '@/i18n/config';

const DURATION = 1500;

/** Counts from zero to `value` the first time the figure scrolls into view. */
export function CountUp({ value, locale }: { value: number; locale: Locale }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const show = (current: number) => {
      node.textContent = formatCount(current, locale);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const progress = Math.min(Math.max((now - start) / DURATION, 0), 1);
          // Ease out, so the figure slows down as it arrives.
          show(Math.round(value * (1 - (1 - progress) ** 3)));
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        show(0);
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.5 }
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      show(value);
    };
  }, [value, locale]);

  // The server renders the final figure, so it is right without scripts.
  return (
    <span ref={ref} className='tabular-nums'>
      {formatCount(value, locale)}
    </span>
  );
}
