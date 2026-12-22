'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { DirectoryMember } from '@/features/members/api/types';
import type { Locale } from '@/i18n/config';
import { localePath } from '@/i18n/routes';
import { cn } from '@/lib/utils';
import { focusRing } from './primitives';

const ROTATE_MS = 5000;
const SHOWN = 6;

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

interface MemberRotatorProps {
  members: DirectoryMember[];
  locale: Locale;
}

export function MemberRotator({ members, locale }: MemberRotatorProps) {
  const [visibleMembers, setVisibleMembers] = useState(() => members.slice(0, SHOWN));

  useEffect(() => {
    if (members.length <= SHOWN) return;

    const timer = window.setInterval(() => {
      setVisibleMembers(shuffle(members).slice(0, SHOWN));
    }, ROTATE_MS);

    return () => window.clearInterval(timer);
  }, [members]);

  const directoryPath = localePath(locale, 'members.directory');

  return (
    <ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4'>
      {visibleMembers.map((member) => (
        <li
          key={member.id}
          className='flex motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-500 motion-safe:ease-out'
        >
          <Link
            href={`${directoryPath}/${member.id}`}
            className={cn(
              'flex w-full flex-col items-center gap-2 rounded-[12px] border border-vsta-bg-300 bg-vsta-bg-50 px-4 py-6 text-center transition-colors hover:border-vsta-primary-400',
              focusRing
            )}
          >
            <span
              aria-hidden
              className='flex size-14 items-center justify-center overflow-hidden rounded-full bg-vsta-secondary-100 text-lg/[1.35] font-bold text-vsta-primary-800'
            >
              {member.logo ? (
                <Image
                  src={member.logo}
                  alt=''
                  width={56}
                  height={56}
                  unoptimized
                  className='size-full object-contain'
                />
              ) : (
                member.name.trim().charAt(0).toUpperCase()
              )}
            </span>
            <span className='line-clamp-2 text-base/[1.4] font-bold break-words text-vsta-fg-950'>
              {member.name}
            </span>
            {member.province && (
              <span className='text-[13px]/[1.5] text-vsta-fg-700'>{member.province}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
