import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostFeed } from '@/features/blog/components/public/post-feed';
import { ContactPage } from '@/features/landing/components/contact-page';
import { ContentPage } from '@/features/landing/components/content-page';
import { containerClass } from '@/features/landing/components/primitives';
import { findSection } from '@/features/landing/constants/navigation';
import { getMenuPages } from '@/features/landing/menu-pages';
import { isLocale } from '@/i18n/config';
import { getSiteInfo } from '@/features/settings/server';
import { getSectionRoute, localePath, SECTION_IDS } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { shareMetadata } from '@/lib/seo';
import { cn } from '@/lib/utils';

export const dynamicParams = false;

export function generateStaticParams({ params }: { params: { locale: string } }) {
  const { locale } = params;
  if (!isLocale(locale)) return [];
  return SECTION_IDS.map((id) => ({ section: getSectionRoute(id).slug[locale] }));
}

async function findBySlug(params: PageProps<'/[locale]/[section]'>['params']) {
  const [locale, t, menuPages] = await Promise.all([getLocale(), getDictionary(), getMenuPages()]);
  return findSection(t.common.menu, locale, (await params).section, menuPages);
}

export async function generateMetadata({
  params
}: PageProps<'/[locale]/[section]'>): Promise<Metadata> {
  const [section, locale] = await Promise.all([findBySlug(params), getLocale()]);
  if (!section) return {};
  const { description } = await getSiteInfo();
  return shareMetadata({
    locale,
    title: section.mobileLabel ?? section.label,
    description,
    path: section.href,
    languagePath: (item) => localePath(item, section.id)
  });
}

export default async function SectionPage({
  params,
  searchParams
}: PageProps<'/[locale]/[section]'>) {
  const section = await findBySlug(params);
  if (!section) notFound();

  if (section.id === 'contact') return <ContactPage />;
  // The news section opens with its articles; the others only list their pages.
  if (section.id !== 'news') return <ContentPage section={section} />;

  const [query, t] = await Promise.all([searchParams, getDictionary()]);

  return (
    <ContentPage section={section}>
      <div className={cn(containerClass, 'flex flex-col gap-6 pt-8 lg:pt-14')}>
        <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950 lg:text-[26px]/[1.3]'>
          {t.blog.latest}
        </h2>
        <PostFeed path={section.href} searchParams={query} filters />
      </div>
    </ContentPage>
  );
}
