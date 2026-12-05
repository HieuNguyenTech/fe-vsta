import Image from 'next/image';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { formatMonth } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import type { MenuGroup, MenuPage } from '../constants/navigation';
import { PagePager } from './page-pager';
import { containerClass, Eyebrow, focusRing } from './primitives';
import { SectionNav } from './section-nav';
import { SectionOverview } from './section-overview';

/** What a page managed in the dashboard shows around its content. */
export type Article = {
  description: string;
  updatedAt: string;
  cover?: { url: string; caption: string };
  /** Replaces the default byline. */
  meta?: React.ReactNode;
};

/**
 * Frame of every menu page. Without `page` it is the overview of a section.
 * The design has no inner pages for most sections yet, so their body is a placeholder.
 */
export async function ContentPage({
  section,
  page,
  article,
  intro,
  standalone,
  withoutMenu,
  children
}: {
  section: MenuGroup;
  page?: MenuPage;
  article?: Article;
  /** A line under the title, for pages built from code rather than from a CMS article. */
  intro?: string;
  /** Hides the section menu and the link to the next page, for a page that is a tool of its own. */
  standalone?: boolean;
  /** Hides only the section menu beside the page; the link to the next page stays. */
  withoutMenu?: boolean;
  children?: React.ReactNode;
}) {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  const sectionTitle = section.mobileLabel ?? section.label;
  const title = page?.label ?? sectionTitle;

  // A section without pages still gets the overview frame when it has a body of its own.
  if (!page && (section.items || children)) {
    const description =
      section.id && section.id !== 'contact'
        ? t.contentPage.sections[section.id].description
        : undefined;

    return (
      <>
        <div className='relative overflow-hidden bg-vsta-primary-800 py-8 lg:py-12'>
          <Icons.sprout
            aria-hidden
            stroke={1}
            className='pointer-events-none absolute right-[max(1rem,calc(50%-600px))] -bottom-10 size-64 text-vsta-primary-500/40 max-md:hidden'
          />
          <div className={cn(containerClass, 'relative flex flex-col gap-3')}>
            <Breadcrumbs title={title} tone='dark' />
            <h1 className='text-2xl/[1.25] font-bold text-vsta-bg-50 lg:text-[34px]/[1.25]'>
              {title}
            </h1>
            {description && (
              <p className='max-w-[640px] text-[15px]/[1.6] text-vsta-bg-200'>{description}</p>
            )}
          </div>
        </div>
        {children}
        {section.items && <SectionOverview section={section} />}
      </>
    );
  }

  const items = section.items ?? [];
  const hasSidebar = Boolean(page) && !standalone && !withoutMenu && items.length > 0;
  const currentIndex = items.findIndex((item) => item.href === page?.href);

  return (
    <>
      <BreadcrumbBar section={page ? section : undefined} title={title} />

      <div
        className={cn(
          containerClass,
          'grid items-start gap-6 py-6 lg:gap-12 lg:py-12',
          hasSidebar && 'lg:grid-cols-[minmax(0,1fr)_262px]'
        )}
      >
        {/* First in the document, so it sits above the article on small screens. */}
        {page && hasSidebar && (
          <SectionNav title={sectionTitle} items={items} current={page} className='lg:order-last' />
        )}

        <div className='flex min-w-0 flex-col gap-10'>
          <article className='flex min-w-0 flex-col gap-6'>
            <header className='flex flex-col gap-3 border-b border-vsta-bg-300 pb-5'>
              {page && <Eyebrow>{sectionTitle}</Eyebrow>}
              <h1 className='text-2xl/[1.3] font-bold break-words text-vsta-fg-950 lg:text-[32px]/[1.3]'>
                {title}
              </h1>
              {intro && !article?.description && (
                <p className='text-[17px]/[1.65] break-words text-vsta-fg-800'>{intro}</p>
              )}
              {article?.description && (
                <p className='text-[17px]/[1.65] break-words text-vsta-fg-950'>
                  {article.description}
                </p>
              )}
              {article && (
                <p className='flex flex-wrap items-center gap-x-2 text-[13px]/[1.5] text-vsta-fg-600'>
                  {article.meta ?? (
                    <>
                      <span>{t.contentPage.byline}</span>
                      <span aria-hidden>·</span>
                      <span>
                        {t.contentPage.updated}{' '}
                        <time dateTime={article.updatedAt}>
                          {formatMonth(article.updatedAt, locale)}
                        </time>
                      </span>
                    </>
                  )}
                </p>
              )}
            </header>

            {article?.cover && (
              <figure className='flex flex-col gap-2'>
                {/* Uploaded to the backend, whose host differs between environments. */}
                <Image
                  src={article.cover.url}
                  alt={article.cover.caption}
                  width={1200}
                  height={650}
                  unoptimized
                  loading='eager'
                  className='aspect-[24/13] w-full rounded-[8px] bg-vsta-bg-200 object-cover'
                />
                {article.cover.caption && (
                  <figcaption className='text-center text-[13px]/[1.5] text-vsta-fg-600'>
                    {article.cover.caption}
                  </figcaption>
                )}
              </figure>
            )}

            {children ??
              // A page with a summary or an image is not empty.
              (article?.description || article?.cover ? null : (
                <div className='flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-[12px] border border-dashed border-vsta-bg-400 bg-vsta-bg-100 p-8 text-center text-[15px]/[1.6] text-vsta-fg-700'>
                  <Icons.post aria-hidden stroke={1.25} className='size-10 text-vsta-primary-400' />
                  {t.contentPage.placeholder}
                </div>
              ))}
          </article>

          {currentIndex >= 0 && !standalone && (
            <PagePager
              previous={items[currentIndex - 1]}
              next={items[currentIndex + 1]}
              labels={t.contentPage}
            />
          )}
        </div>
      </div>
    </>
  );
}

/** The strip with the breadcrumbs above the content of a page. */
export function BreadcrumbBar(props: { section?: MenuGroup; page?: MenuPage; title: string }) {
  return (
    <div className='border-b border-vsta-bg-200 bg-vsta-bg-100 py-3'>
      <div className={containerClass}>
        <Breadcrumbs {...props} tone='light' />
      </div>
    </div>
  );
}

export async function Breadcrumbs({
  section,
  page,
  title,
  tone
}: {
  /** Absent when the current page is the section itself. */
  section?: MenuGroup;
  /** Optional page link between the section and the current item. */
  page?: MenuPage;
  title: string;
  tone: 'dark' | 'light';
}) {
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  const dark = tone === 'dark';
  const linkClass = cn(
    'rounded-[4px] hover:underline',
    dark ? 'hover:text-vsta-accent-400' : 'text-vsta-primary-700',
    focusRing
  );
  const separator = (
    <span aria-hidden className={dark ? 'text-vsta-bg-400' : 'text-vsta-fg-400'}>
      /
    </span>
  );

  return (
    <nav aria-label={t.contentPage.breadcrumb}>
      <ol
        className={cn(
          'flex flex-wrap items-center gap-2 text-[13px]/[1.5]',
          dark ? 'text-vsta-bg-200' : 'text-vsta-fg-800'
        )}
      >
        <li>
          <Link href={localePath(locale)} className={linkClass}>
            {t.common.menu.home.label}
          </Link>
        </li>
        {section && (
          <li className='flex items-center gap-2'>
            {separator}
            <Link href={section.href} className={linkClass}>
              {section.mobileLabel ?? section.label}
            </Link>
          </li>
        )}
        {page && (
          <li className='flex items-center gap-2'>
            {separator}
            <Link href={page.href} className={linkClass}>
              {page.label}
            </Link>
          </li>
        )}
        <li
          aria-current='page'
          className={cn('flex items-center gap-2', dark && 'text-vsta-accent-400')}
        >
          {separator}
          {title}
        </li>
      </ol>
    </nav>
  );
}
