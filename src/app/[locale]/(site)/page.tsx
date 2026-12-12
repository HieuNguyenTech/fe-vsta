import type { Metadata } from 'next';
import { connection } from 'next/server';
import { EventsMembers } from '@/features/landing/components/events-members';
import { HeroSlider } from '@/features/landing/components/hero-slider';
import { LinkPortals } from '@/features/landing/components/link-portals';
import { LogoCarousel } from '@/features/landing/components/logo-carousel';
import { LookupAndAbout } from '@/features/landing/components/lookup-and-about';
import { LookupLegal } from '@/features/landing/components/lookup-legal';
import { NewsBoard } from '@/features/landing/components/news-board';
import { NewsletterBand } from '@/features/landing/components/newsletter-band';
import { Reveal } from '@/features/landing/components/reveal';
import { ScienceLibrary } from '@/features/landing/components/science-library';
import { StatsStrip } from '@/features/landing/components/stats-strip';
import { getHomeBanners, getHomeLogos } from '@/features/landing/server';
import { getSiteInfo } from '@/features/settings/server';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { shareMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [locale, t, { description }] = await Promise.all([
    getLocale(),
    getDictionary(),
    getSiteInfo()
  ]);

  return shareMetadata({
    locale,
    title: t.home.meta.title,
    description,
    path: localePath(locale),
    languagePath: (item) => localePath(item)
  });
}

export default async function HomePage() {
  // The member list is reshuffled on every request, so this page cannot be prerendered.
  await connection();
  const [t, banners, logos] = await Promise.all([
    getDictionary(),
    getHomeBanners(),
    getHomeLogos()
  ]);

  return (
    <>
      <h1 className='sr-only'>{t.home.meta.title}</h1>
      <HeroSlider initialBanners={banners ?? undefined} />
      <StatsStrip />
      <Reveal>
        <LogoCarousel initialLogos={logos ?? undefined} />
      </Reveal>
      <Reveal>
        <NewsBoard />
      </Reveal>
      <Reveal>
        <LookupAndAbout />
      </Reveal>
      <Reveal>
        <LookupLegal />
      </Reveal>
      <Reveal>
        <EventsMembers />
      </Reveal>
      <Reveal>
        <ScienceLibrary />
      </Reveal>
      <Reveal>
        <LinkPortals />
      </Reveal>
      <Reveal>
        <NewsletterBand />
      </Reveal>
    </>
  );
}
