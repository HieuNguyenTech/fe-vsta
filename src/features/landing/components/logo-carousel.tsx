'use client';

import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { getLogos } from '@/features/logos/api/service';
import type { Logo } from '@/features/logos/api/types';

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
      className='h-16 w-full object-contain lg:h-24'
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

export function LogoCarousel({ initialLogos }: { initialLogos?: Logo[] }) {
  const logos = useQuery({
    queryKey: ['landing', 'logos'],
    queryFn: () => getLogos('carousel'),
    initialData: initialLogos
  });
  const items = [...(logos.data ?? [])].sort((a, b) => a.order - b.order);
  if (items.length === 0) return null;

  // Up to 6 logos fit on screen, so they stay still; more than that scroll as a marquee.
  const scrolls = items.length > MAX_VISIBLE;

  return (
    <section className='border-y py-10 lg:py-14'>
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
