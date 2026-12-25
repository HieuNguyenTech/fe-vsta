'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Fragment, useEffect, useState } from 'react';
import { useI18n } from '@/i18n/provider';
import { localePath } from '@/i18n/routes';
import { cn } from '@/lib/utils';
import { useLogo } from './logo-provider';
import { focusRing } from './primitives';

const LETTER_MS = 65;
/** How long one letter takes to come in: the length of `animate-vsta-letter`. */
const LETTER_IN_MS = 500;
/** How long the whole name stays before it comes in again. */
const REST_MS = 3000;

/** Shows a line one letter after another, once, when the page opens. */
function LetterByLetter({ text, start = 0 }: { text: string; start?: number }) {
  let index = start;
  return (
    <span>
      {text.split(' ').map((word, wordIndex) => (
        <span key={wordIndex}>
          {wordIndex > 0 && ' '}
          {/* A word never breaks across lines. */}
          <span className='inline-block whitespace-nowrap'>
            {Array.from(word).map((letter) => {
              const delay = index++ * LETTER_MS;
              return (
                <span
                  key={delay}
                  className='inline-block motion-safe:animate-vsta-letter'
                  style={{ animationDelay: `${delay}ms` }}
                >
                  {letter}
                </span>
              );
            })}
          </span>
        </span>
      ))}
    </span>
  );
}

export function Logo({ theme = 'light' }: { theme?: 'light' | 'dark' }) {
  const dark = theme === 'dark';
  const { locale, t } = useI18n();
  const logo = useLogo();
  const [round, setRound] = useState(0);
  const letters = Array.from(logo.line1 + logo.line2).length;

  // Once every letter is in, the name rests for a moment and comes in again.
  useEffect(() => {
    if (dark || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(
      () => setRound((value) => value + 1),
      letters * LETTER_MS + LETTER_IN_MS + REST_MS
    );
    return () => clearTimeout(timer);
  }, [dark, letters, round]);

  return (
    <Link
      href={localePath(locale)}
      aria-label={t.common.logo.homeLabel}
      className={cn('flex min-w-0 items-center gap-3 rounded-[6px]', focusRing)}
    >
      <Image
        src={logo.url}
        // An uploaded logo is on the backend, whose host differs between environments.
        unoptimized={!logo.url.startsWith('/')}
        alt={logo.tagline}
        width={263}
        height={193}
        className='h-auto w-14 shrink-0 object-contain sm:w-[80px] xl:w-[96px]'
      />
      <span
        lang='vi'
        translate='no'
        className={cn(
          'flex min-w-0 flex-col gap-0.5 font-bold',
          dark
            ? 'text-vsta-bg-50 text-xs/[1.3] sm:text-sm/[1.3] xl:text-base/[1.3]'
            : 'text-vsta-primary-800 text-sm/[1.3] sm:text-lg/[1.3] xl:text-[22px]/[1.3] 2xl:text-2xl/[1.3]'
        )}
      >
        {dark ? (
          <>
            <span>{logo.line1}</span>
            <span>{logo.line2}</span>
          </>
        ) : (
          // A new key starts the letters over.
          <Fragment key={round}>
            <LetterByLetter text={logo.line1} />
            <LetterByLetter text={logo.line2} start={Array.from(logo.line1).length} />
          </Fragment>
        )}
        <span
          className={cn(
            'font-semibold uppercase',
            dark
              ? 'text-xs/[1.4] tracking-[2px] text-vsta-accent-300 max-sm:text-[9px]'
              : 'text-[8px]/[1.3] tracking-[1px] text-vsta-fg-600 sm:text-xs/[1.4] sm:tracking-[2px]'
          )}
        >
          {logo.tagline}
        </span>
      </span>
    </Link>
  );
}
