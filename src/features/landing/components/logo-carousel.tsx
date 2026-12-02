'use client';

import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { getLogos } from '@/features/logos/api/service';
import type { Logo } from '@/features/logos/api/types';
import { useI18n } from '@/i18n/provider';

/** At most this many logos are visible at once (fewer on small screens). */
const MAX_VISIBLE = 6;

// Every logo gets an equal slot: 3 per row on phones, 4 on tablets, 6 on desktop.
const SLOT = 'w-[calc(100cqw/var(--n))] shrink-0 px-4 lg:px-6';

function LogoItem({ logo }: { logo: Logo }) {
  const image = (
    <Image
      src={logo.imageUrl}
      alt={logo.name}
      width={240}
      height={120}
      loading='lazy'
      className='h-16 w-full object-contain opacity-80 grayscale transition hover:opacity-100 hover:grayscale-0 lg:h-24'
    />
  );

  return (
    <div className={SLOT}>
      {logo.linkUrl ? (
        <a href={logo.linkUrl} target='_blank' rel='noreferrer' className='block'>
          {image}
        </a>
      ) : (
        image
      )}
    </div>
  );
}

export function LogoCarousel() {
  const {
    t: {
      home: { partners: t }
    }
  } = useI18n();
  const logos = useQuery({ queryKey: ['landing', 'logos'], queryFn: getLogos });
  const items = [...(logos.data ?? [])].sort((a, b) => a.order - b.order);
  if (items.length === 0) return null;

  // Up to 6 logos fit on screen, so they stay still; more than that scroll as a marquee.
  const scrolls = items.length > MAX_VISIBLE;

  return (
    <section className='border-y py-10 lg:py-14'>
      <div className='mx-auto mb-8 flex max-w-[760px] flex-col gap-3 px-4 text-center'>
        <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950 lg:text-[26px]/[1.3]'>{t.title}</h2>
        <p className='text-[15px]/[1.6] text-vsta-fg-700 lg:text-base/[1.6]'>{t.description}</p>
      </div>
      <div className='mx-auto max-w-[1392px] px-4 [--n:3] md:[--n:4] lg:px-24 lg:[--n:6]'>
        <div className='[container-type:inline-size]'>
          {scrolls ? (
            <div className='logo-marquee overflow-hidden'>
              {/* The list is rendered twice so the loop is seamless. */}
              <div className='logo-marquee-track flex w-max items-center'>
                {[...items, ...items].map((logo, index) => (
                  <LogoItem key={`${logo.id}-${index}`} logo={logo} />
                ))}
              </div>
            </div>
          ) : (
            <div className='flex flex-wrap items-center justify-center gap-y-6'>
              {items.map((logo) => (
                <LogoItem key={logo.id} logo={logo} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
