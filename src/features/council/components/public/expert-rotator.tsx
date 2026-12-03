'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Icons } from '@/components/icons';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

/** One expert, with the texts already chosen for the language of the page. */
export type ExpertCard = {
  name: string;
  field: string;
  organization: string;
  avatarUrl: string;
};

/** Experts shown at a time. */
export const EXPERTS_PER_PAGE = 6;
/** How long a group stays before the next one comes. */
const INTERVAL_MS = 3000;
/** How far the pointer must travel sideways to flip, in pixels. */
const SWIPE_DISTANCE = 48;

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const focusRing =
  'outline-none focus-visible:ring-2 focus-visible:ring-vsta-primary-400 focus-visible:ring-offset-2';

const arrowButton =
  'flex size-8 cursor-pointer items-center justify-center rounded-full border border-vsta-bg-300 bg-vsta-bg-50 text-vsta-fg-900 hover:bg-vsta-bg-200';

/**
 * The experts, a group of six at a time. When there are more, the next group comes after a few
 * seconds. A group can also be picked with the arrows and the dots, flipped by dragging the list
 * sideways (a mouse drag or a swipe), or changed with the arrow keys. The change by itself waits
 * while the pointer or the keyboard focus is on the list, and does not happen for people who
 * asked for less motion.
 */
export function ExpertRotator({
  experts,
  labels
}: {
  experts: ExpertCard[];
  labels: {
    /** Name of the whole list, for a screen reader. */
    list: string;
    /** Name of the group of dots. */
    groups: string;
    /** Name of one dot, with `{page}` for its number. */
    goTo: string;
    previous: string;
    next: string;
  };
}) {
  const groups = Math.max(1, Math.ceil(experts.length / EXPERTS_PER_PAGE));
  const [current, setCurrent] = useState(0);
  // Where the cards come from: 1 from the right, -1 from the left, 0 at the start.
  const [direction, setDirection] = useState<-1 | 0 | 1>(0);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  // Asked for less motion: nothing changes by itself. The server renders as if it was.
  const reducedMotion = useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true
  );
  // The list can shrink while the page is open: never point past its last group.
  const group = Math.min(current, groups - 1);

  function step(by: 1 | -1) {
    setDirection(by);
    setCurrent((group + by + groups) % groups);
  }

  function pick(target: number) {
    if (target === group) return;
    setDirection(target > group ? 1 : -1);
    setCurrent(target);
  }

  // One timer for each group: choosing a group by hand starts the countdown again.
  useEffect(() => {
    if (groups < 2 || paused || reducedMotion) return;
    const timer = window.setTimeout(() => {
      setDirection(1);
      setCurrent((group + 1) % groups);
    }, INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [group, groups, paused, reducedMotion]);

  function endDrag(event: React.PointerEvent) {
    const from = start.current;
    start.current = null;
    setDragging(false);
    if (!from || groups < 2) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    // Mostly sideways and far enough; dragging to the left brings the next group.
    if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
  }

  // The arrow keys flip the group while the focus is on one of the buttons.
  function flipWithKeys(event: React.KeyboardEvent) {
    if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'ArrowRight') step(1);
  }

  const shown = experts.slice(group * EXPERTS_PER_PAGE, (group + 1) * EXPERTS_PER_PAGE);

  return (
    <div
      className='flex min-w-0 flex-col gap-4'
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* `touch-pan-y` leaves vertical scrolling to the browser, so only sideways moves flip. */}
      <div
        role='region'
        aria-roledescription='carousel'
        aria-label={labels.list}
        className={cn(
          groups > 1 && 'touch-pan-y select-none',
          groups > 1 && (dragging ? 'cursor-grabbing' : 'cursor-grab')
        )}
        onPointerDown={(event) => {
          // The main button of a mouse, or a finger or a pen.
          if (groups < 2 || (event.pointerType === 'mouse' && event.button !== 0)) return;
          start.current = { x: event.clientX, y: event.clientY };
          setDragging(true);
          // Keeps the events coming when the pointer leaves the list.
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={endDrag}
        onPointerCancel={() => {
          start.current = null;
          setDragging(false);
        }}
      >
        {/* A new key restarts the entrance animation of the cards. */}
        <ul key={group} className='grid gap-4 md:grid-cols-2'>
          {shown.map((expert, index) => (
            <li
              key={`${group}-${index}`}
              style={
                {
                  '--stagger-index': index,
                  '--slide-from': `${direction * 28}px`
                } as React.CSSProperties
              }
              className={cn(
                direction === 0 ? 'stagger-in' : 'stagger-slide',
                'flex items-center gap-4 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4'
              )}
            >
              <Avatar className='size-14'>
                <AvatarImage src={expert.avatarUrl || undefined} alt='' draggable={false} />
                <AvatarFallback className='bg-vsta-primary-100 text-vsta-primary-700'>
                  <Icons.teams aria-hidden className='size-6' />
                </AvatarFallback>
              </Avatar>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <h3 className='text-[15px]/[1.4] font-bold break-words text-vsta-fg-950'>
                  {expert.name}
                </h3>
                {expert.field && (
                  <p className='text-[13px]/[1.5] font-medium break-words text-vsta-primary-800'>
                    {expert.field}
                  </p>
                )}
                {expert.organization && (
                  <p className='text-[13px]/[1.5] break-words text-vsta-fg-700'>
                    {expert.organization}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {groups > 1 && (
        <div className='flex items-center justify-center gap-3'>
          <button
            type='button'
            aria-label={labels.previous}
            onClick={() => step(-1)}
            onKeyDown={flipWithKeys}
            className={cn(arrowButton, focusRing)}
          >
            <Icons.chevronLeft aria-hidden className='size-4' />
          </button>
          <div role='group' aria-label={labels.groups} className='flex items-center gap-2'>
            {Array.from({ length: groups }, (_, index) => (
              <button
                key={index}
                type='button'
                aria-label={labels.goTo.replace('{page}', String(index + 1))}
                aria-current={index === group ? 'true' : undefined}
                onClick={() => pick(index)}
                onKeyDown={flipWithKeys}
                className={cn(
                  'h-2 cursor-pointer rounded-full transition-all',
                  focusRing,
                  index === group
                    ? 'w-6 bg-vsta-primary-700'
                    : 'w-2 bg-vsta-bg-400 hover:bg-vsta-primary-400'
                )}
              />
            ))}
          </div>
          <button
            type='button'
            aria-label={labels.next}
            onClick={() => step(1)}
            onKeyDown={flipWithKeys}
            className={cn(arrowButton, focusRing)}
          >
            <Icons.chevronRight aria-hidden className='size-4' />
          </button>
        </div>
      )}
    </div>
  );
}
