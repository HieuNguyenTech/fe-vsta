'use client';

import { useEffect, useRef } from 'react';

const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** Later cards of a long grid arrive together, so nobody waits for them. */
const MAX_STEPS = 6;

/** The cards of the grids inside, without those of a grid within a card. */
function gridCards(root: HTMLElement) {
  const cards = [...root.querySelectorAll<HTMLElement>('.grid > *')];
  return cards.filter((card) => !cards.some((other) => other !== card && other.contains(card)));
}

/** Slides its content up the first time it scrolls into view, its cards one after another. */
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
            { opacity: 0, transform: 'translateY(72px)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 900, easing: EASING }
        );
        gridCards(node).forEach((card, index) => {
          card.animate(
            [
              { opacity: 0, transform: 'translateY(48px) scale(0.94)' },
              { opacity: 1, transform: 'none' }
            ],
            // `backwards` keeps a card hidden until its turn.
            {
              duration: 800,
              delay: 200 + Math.min(index, MAX_STEPS) * 130,
              easing: EASING,
              fill: 'backwards'
            }
          );
        });
      },
      // A section taller than the screen never reaches a share of itself, so use a margin.
      { rootMargin: '0px 0px -120px 0px' }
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
