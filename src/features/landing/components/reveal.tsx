'use client';

import { useEffect, useRef } from 'react';

/** Fades its content up the first time it scrolls into view. */
export function Reveal({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Hidden only by script, and only below the fold: nothing on screen blinks.
    if (node.getBoundingClientRect().top < window.innerHeight) return;

    node.style.opacity = '0';
    const show = () => {
      observer.disconnect();
      node.style.opacity = '';
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        show();
        node.animate(
          [
            { opacity: 0, transform: 'translateY(32px)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 700, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      },
      // A section taller than the screen never reaches a share of itself, so use a margin.
      { rootMargin: '0px 0px -80px 0px' }
    );
    observer.observe(node);
    // Someone tabbing into a section must see it.
    node.addEventListener('focusin', show);

    return () => {
      show();
      node.removeEventListener('focusin', show);
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
