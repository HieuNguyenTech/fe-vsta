import { getDictionary } from '@/i18n/server';
import { getHomeLinkLogos } from '../server';
import { containerClass } from './primitives';
import { LinkPortalsCarousel } from './link-portals-carousel';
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
        <LinkPortalsCarousel items={items} />
      </div>
    </section>
  );
}
