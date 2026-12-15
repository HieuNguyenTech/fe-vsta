import Image from 'next/image';
import { getDictionary } from '@/i18n/server';
import { getHomeLinkLogos } from '../server';
import { containerClass, focusRing } from './primitives';
import { cn } from '@/lib/utils';

/** Titled cards that link to related portals; swipe or scroll sideways when they do not fit. */
export async function LinkPortals() {
  const [t, logos] = await Promise.all([getDictionary(), getHomeLinkLogos()]);
  const items = [...(logos ?? [])].sort((a, b) => a.order - b.order);
  if (items.length === 0) return null;

  return (
    <section className='border-y py-10 lg:py-14'>
      <div className={cn(containerClass, 'flex flex-col gap-8')}>
        <div className='flex flex-col items-center gap-3'>
          <h2 className='text-center text-xl/[1.3] font-bold text-vsta-fg-950 uppercase lg:text-[26px]/[1.3]'>
            {t.home.portalLinks.title}
          </h2>
          <span className='h-1 w-14 rounded-full bg-vsta-primary-600' aria-hidden />
        </div>
        <ul className='flex snap-x gap-4 overflow-x-auto pb-3 lg:flex-wrap lg:justify-center lg:gap-6 lg:overflow-visible'>
          {items.map((logo) => (
            <li
              key={logo.id}
              className='w-[70%] shrink-0 snap-start sm:w-[40%] md:w-[30%] lg:w-[calc((100%-5*1.5rem)/6)]'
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
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
