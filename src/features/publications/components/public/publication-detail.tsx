import Link from 'next/link';
import { Icons } from '@/components/icons';
import {
  buttonStyles,
  containerClass,
  Eyebrow,
  focusRing
} from '@/features/landing/components/primitives';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import type { Publication } from '../../api/types';
import { getPublicPublications } from '../../server';
import { PublicationCover } from '../publication-cover';
import { fileFormat, getViewerUrl, isDocxUrl, isViewableUrl } from '@/lib/document-file';
import { ContentsEntry, ReaderFrame, ReaderProvider } from './pdf-reader';
import { PublicationCard, type PublicationLabels } from './publication-card';

/** The address of a publication's page, or of the list when without a slug. */
export function publicationPath(locale: Parameters<typeof localePath>[0], slug?: string) {
  const list = localePath(locale, 'library.publications');
  return slug ? `${list}/${slug}` : list;
}

/** The public page of one publication: what it is, its table of contents and a reader. */
export async function PublicationDetailPage({
  publication,
  startPage
}: {
  publication: Publication;
  /** Page of the file the reader opens at. */
  startPage?: number;
}) {
  const [locale, t, all] = await Promise.all([
    getLocale(),
    getDictionary(),
    getPublicPublications()
  ]);
  const text = t.contentPage;
  const labels: PublicationLabels = {
    kinds: text.publicationKinds,
    pages: text.publicationPages,
    readOnline: text.publicationReadOnline,
    downloadPdf: text.publicationDownloadPdf,
    viewDetail: text.publicationViewDetail
  };
  const related = publication.related
    .map((id) => all.find((item) => item.id === id))
    .filter((item): item is Publication => !!item);
  const canRead = !!publication.pdfUrl && isViewableUrl(publication.pdfUrl);
  // A Word file has no fixed pages, so its table of contents cannot jump to one.
  const canJump = canRead && !isDocxUrl(publication.pdfUrl);
  const paragraphs = publication.about.split(/\n{2,}/).filter(Boolean);
  const here = publicationPath(locale, publication.slug);
  const crumbs = [
    { href: localePath(locale), label: t.common.menu.home.label },
    { href: localePath(locale, 'library'), label: t.common.menu.library.label },
    { href: publicationPath(locale), label: t.common.menu.library.pages.publications }
  ];

  return (
    <ReaderProvider initialPage={startPage}>
      <div className='bg-vsta-primary-900 py-10 text-white lg:py-14'>
        <div
          className={cn(
            containerClass,
            'grid items-start gap-8 lg:grid-cols-[205px_minmax(0,1fr)] lg:gap-12'
          )}
        >
          <PublicationCover
            url={publication.coverUrl}
            title={publication.title}
            kind={publication.kind}
            className='w-40 text-xl lg:w-full'
          />
          <div className='flex min-w-0 flex-col gap-4'>
            <nav aria-label={text.breadcrumb}>
              <ol className='flex flex-wrap items-center gap-2 text-[13px]/[1.5] text-white/70'>
                {[...crumbs, { href: here, label: publication.title }].map((crumb, index, all) => (
                  <li key={crumb.href} className='flex items-center gap-2'>
                    {index > 0 && <span aria-hidden>/</span>}
                    {index < all.length - 1 ? (
                      <Link
                        href={crumb.href}
                        className={cn('rounded-[4px] hover:text-white hover:underline', focusRing)}
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span aria-current='page' className='break-words text-white'>
                        {index === all.length - 1 && publication.title.length > 40
                          ? `${publication.title.slice(0, 40)}…`
                          : crumb.label}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
            <p className='text-xs/[1.4] font-semibold tracking-[2px] text-vsta-accent-400 uppercase'>
              {labels.kinds[publication.kind]}
              {publication.year ? ` · ${publication.year}` : ''}
            </p>
            <h1 className='text-3xl/[1.2] font-bold break-words lg:text-[38px]/[1.2]'>
              {publication.title}
            </h1>
            {publication.description && (
              <p className='max-w-[640px] text-[15px]/[1.65] break-words text-white/85'>
                {publication.description}
              </p>
            )}
            {publication.stats.length > 0 && (
              <dl className='grid grid-cols-2 gap-6 border-y border-white/15 py-4 sm:grid-cols-4'>
                {publication.stats.map((stat) => (
                  <div key={stat.label} className='flex flex-col'>
                    <dt className='order-2 text-[13px] text-white/70'>{stat.label}</dt>
                    <dd className='text-3xl/[1.2] font-bold text-vsta-accent-400'>{stat.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {publication.pdfUrl && (
              <p className='flex flex-wrap gap-3'>
                {canRead && (
                  <a href='#reader' className={buttonStyles({ className: 'w-fit' })}>
                    {text.publicationReadOnline}
                    <Icons.arrowRight aria-hidden className='size-4' />
                  </a>
                )}
                {publication.pdfUrl && (
                  <a
                    href={publication.pdfUrl}
                    target='_blank'
                    rel='noreferrer'
                    className={cn(
                      'inline-flex h-11 items-center gap-2 rounded-[6px] border border-white/40 px-4 text-sm font-semibold text-white hover:bg-white/10',
                      focusRing
                    )}
                  >
                    {interpolate(text.publicationDownloadPdfLong, {
                      format: fileFormat(publication.pdfUrl)
                    })}
                    <Icons.arrowRight aria-hidden className='size-4' />
                  </a>
                )}
              </p>
            )}
          </div>
        </div>
      </div>

      {(paragraphs.length > 0 || publication.chapters.length > 0) && (
        <div
          className={cn(
            containerClass,
            'grid items-start gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16 lg:py-14'
          )}
        >
          <section className='flex min-w-0 flex-col gap-3'>
            <Eyebrow>{text.publicationAboutEyebrow}</Eyebrow>
            <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950'>{text.publicationAbout}</h2>
            {paragraphs.map((paragraph) => (
              <p key={paragraph} className='text-[15px]/[1.7] break-words text-vsta-fg-800'>
                {paragraph}
              </p>
            ))}
          </section>
          {publication.chapters.length > 0 && (
            <aside
              id='contents'
              className='scroll-mt-20 rounded-[8px] border border-vsta-bg-300 bg-white p-5'
            >
              <h2 className='mb-3 text-base font-bold text-vsta-fg-950'>{text.publicationToc}</h2>
              <ol className='divide-y divide-vsta-bg-200 text-sm/[1.5]'>
                {publication.chapters.map((chapter) => (
                  <li key={`${chapter.page}-${chapter.title}`}>
                    {canJump ? (
                      <ContentsEntry
                        page={chapter.page}
                        className={cn(
                          'flex w-full items-start justify-between gap-4 py-2.5 text-left text-vsta-fg-800 hover:text-vsta-primary-700',
                          focusRing
                        )}
                      >
                        <span className='min-w-0'>{chapter.title}</span>
                        <span className='shrink-0 text-vsta-fg-700 tabular-nums'>
                          {chapter.page}
                        </span>
                      </ContentsEntry>
                    ) : (
                      <span className='flex items-start justify-between gap-4 py-2.5 text-vsta-fg-800'>
                        <span className='min-w-0'>{chapter.title}</span>
                        <span className='shrink-0 text-vsta-fg-700 tabular-nums'>
                          {chapter.page}
                        </span>
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </aside>
          )}
        </div>
      )}

      {publication.excerpts.length > 0 && (
        <section className='bg-vsta-secondary-50 py-10 lg:py-14'>
          <div className={cn(containerClass, 'flex flex-col gap-6')}>
            <div className='flex flex-col gap-2'>
              <Eyebrow>{text.publicationExcerptsEyebrow}</Eyebrow>
              <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950'>
                {text.publicationExcerptsTitle}
              </h2>
            </div>
            <ul className='grid gap-4 md:grid-cols-3'>
              {publication.excerpts.map((excerpt) => (
                <li
                  key={`${excerpt.label}-${excerpt.text}`}
                  className='rounded-[8px] border-l-[3px] border-vsta-accent-400 bg-white p-5 shadow-sm'
                >
                  {excerpt.label && (
                    <p className='mb-2 text-[11px] font-semibold tracking-[1.5px] text-vsta-primary-700 uppercase'>
                      {excerpt.label}
                    </p>
                  )}
                  <p className='text-base/[1.55] font-bold break-words text-vsta-fg-950'>
                    {excerpt.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {canRead && publication.pdfUrl && (
        <section id='reader' className='scroll-mt-20 py-10 lg:py-14'>
          <div className={cn(containerClass, 'flex flex-col gap-6')}>
            <div className='flex flex-col gap-2'>
              <Eyebrow>{text.publicationReaderEyebrow}</Eyebrow>
              <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950'>
                {text.publicationReaderTitle}
              </h2>
            </div>
            <div className='overflow-hidden rounded-[8px] border border-vsta-bg-300'>
              <div className='flex items-center justify-between gap-4 bg-vsta-primary-900 px-4 py-2.5 text-[13px] font-semibold text-white'>
                <span className='min-w-0 truncate'>{publication.title}</span>
                <a
                  href={getViewerUrl(publication.pdfUrl)}
                  target='_blank'
                  rel='noreferrer'
                  aria-label={text.publicationFullscreen}
                  className={cn('shrink-0 rounded-[4px] p-1 hover:bg-white/15', focusRing)}
                >
                  <Icons.externalLink aria-hidden className='size-4' />
                </a>
              </div>
              <ReaderFrame
                url={publication.pdfUrl}
                title={publication.title}
                className='h-[80vh] min-h-[480px] w-full bg-vsta-bg-100'
              />
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className='border-t border-vsta-bg-300 bg-vsta-bg-50 py-10 lg:py-14'>
          <div className={cn(containerClass, 'flex flex-col gap-6')}>
            <div className='flex flex-col gap-2'>
              <Eyebrow>{text.publicationRelatedEyebrow}</Eyebrow>
              <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950'>
                {text.publicationRelatedTitle}
              </h2>
            </div>
            <ul className='grid gap-4 lg:grid-cols-2'>
              {related.map((item) => (
                <li key={item.id}>
                  <PublicationCard
                    publication={item}
                    href={publicationPath(locale, item.slug)}
                    labels={labels}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </ReaderProvider>
  );
}
