import Link from 'next/link';
import { Icons, type Icon } from '@/components/icons';
import { getPublicCategories } from '@/features/blog/server';
import { getIntroductionCategories, toExcerpt } from '@/features/introduction/server';
import type { Locale } from '@/i18n/config';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import type { MenuGroup } from '../constants/navigation';
import { buttonStyles, containerClass, Eyebrow, focusRing } from './primitives';

/** Keyed by `<section>.<page>`. Pages that come from the backend use the fallback. */
const PAGE_ICONS: Record<string, Icon> = {
  'members.directory': Icons.teams,
  'members.branches': Icons.mapPin,
  'members.benefits': Icons.badgeCheck,
  'members.join': Icons.userPlus,
  'members.featured': Icons.exclusive,
  'science.focusAreas': Icons.flask,
  'science.projects': Icons.forms,
  'science.articles': Icons.post,
  'science.council': Icons.teams,
  'varieties.byName': Icons.search,
  'varieties.recognised': Icons.circleCheck,
  'varieties.selfDeclared': Icons.forms,
  'varieties.protected': Icons.badgeCheck,
  'varieties.expired': Icons.clock,
  'legal.library': Icons.scale,
  'legal.newDocuments': Icons.notification,
  'legal.selfDeclaration': Icons.forms,
  'legal.protection': Icons.lock,
  'library.photos': Icons.media,
  'library.videos': Icons.video,
  'library.publications': Icons.archive,
  'library.book': Icons.post
};

/** Summaries of the backend's pages by URL. The cards do without them when the backend fails. */
async function getBackendSummaries(section: MenuGroup, locale: Locale) {
  const toEntry = (slug: Record<Locale, string>, summary: string) =>
    [`${section.href}/${slug[locale]}`, summary] as const;
  try {
    if (section.id === 'about') {
      const categories = await getIntroductionCategories();
      return Object.fromEntries(
        categories.map((item) =>
          toEntry(item.slug, item.description[locale] || toExcerpt(item.content[locale]))
        )
      );
    }
    if (section.id === 'news') {
      const categories = await getPublicCategories();
      return Object.fromEntries(
        categories.map((item) => toEntry(item.slug, item.description[locale]))
      );
    }
  } catch (error) {
    console.error(error);
  }
  return {};
}

/** The body of a section's own page: one card for each of its pages. */
export async function SectionOverview({ section }: { section: MenuGroup }) {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  const text = t.contentPage;
  const sectionText: { description: string; pages?: Record<string, string> } | undefined =
    section.id && section.id !== 'contact' ? text.sections[section.id] : undefined;
  const backendSummaries: Record<string, string> = await getBackendSummaries(section, locale);

  return (
    <div className={cn(containerClass, 'flex flex-col gap-6 py-8 lg:gap-8 lg:py-14')}>
      <div className='flex flex-col gap-2'>
        <Eyebrow>{section.mobileLabel ?? section.label}</Eyebrow>
        <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950 lg:text-[26px]/[1.3]'>
          {text.heading}
        </h2>
      </div>

      {/* Cards grow, so an incomplete last row still fills the width. */}
      <ul className='flex flex-wrap gap-3 lg:gap-6'>
        {section.items?.map((item) => {
          const PageIcon = PAGE_ICONS[`${section.id}.${item.pageId}`] ?? Icons.post;
          const summary = item.pageId
            ? sectionText?.pages?.[item.pageId]
            : backendSummaries[item.href];

          return (
            <li
              key={item.href}
              className='flex w-full sm:w-auto sm:grow sm:basis-[calc(50%-0.375rem)] lg:basis-[calc(33.333%-1rem)]'
            >
              <Link
                href={item.href}
                className={cn(
                  'group flex w-full gap-4 rounded-[12px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 transition hover:border-vsta-primary-400 hover:shadow-lg hover:shadow-vsta-primary-900/10 motion-safe:hover:-translate-y-0.5 sm:flex-col sm:p-6',
                  focusRing
                )}
              >
                <span className='flex size-12 shrink-0 items-center justify-center rounded-[10px] bg-vsta-secondary-100 text-vsta-primary-700 transition-colors group-hover:bg-vsta-primary-800 group-hover:text-vsta-accent-400'>
                  <PageIcon aria-hidden className='size-6' stroke={1.75} />
                </span>
                <span className='flex min-w-0 flex-1 flex-col gap-2'>
                  <span className='text-base/[1.4] font-bold text-vsta-fg-950 lg:text-lg/[1.4]'>
                    {item.label}
                  </span>
                  {summary && (
                    <span className='line-clamp-3 text-sm/[1.6] break-words text-vsta-fg-700'>
                      {summary}
                    </span>
                  )}
                  <span className='mt-auto flex items-center gap-1 pt-2 text-sm/[1.4] font-semibold text-vsta-primary-700'>
                    {text.explore}
                    <Icons.arrowRight
                      aria-hidden
                      className='size-4 transition-transform motion-safe:group-hover:translate-x-1'
                    />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <aside className='flex flex-col gap-4 rounded-[12px] border border-vsta-secondary-200 bg-vsta-secondary-50 p-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:p-8'>
        <div className='flex flex-col gap-1'>
          <h2 className='text-lg/[1.35] font-bold text-vsta-fg-950'>{text.help.title}</h2>
          <p className='text-[15px]/[1.6] text-vsta-fg-700'>{text.help.description}</p>
        </div>
        <div className='flex shrink-0 flex-col gap-3 sm:flex-row'>
          <Link href={localePath(locale, 'contact')} className={buttonStyles()}>
            <Icons.mail aria-hidden className='size-4' />
            {text.help.contact}
          </Link>
          <Link
            href={localePath(locale, 'members.join')}
            className={cn(
              buttonStyles({ variant: 'link' }),
              'border border-vsta-primary-500 px-4 hover:bg-vsta-secondary-100 hover:no-underline'
            )}
          >
            <Icons.userPlus aria-hidden className='size-4' />
            {t.common.joinMember}
          </Link>
        </div>
      </aside>
    </div>
  );
}
