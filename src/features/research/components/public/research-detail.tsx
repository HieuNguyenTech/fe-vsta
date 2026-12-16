import Link from 'next/link';
import { pickText } from '@/features/members/localized';
import { Icons } from '@/components/icons';
import {
  Badge,
  buttonStyles,
  containerClass,
  focusRing
} from '@/features/landing/components/primitives';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import type { ResearchProject } from '../../api/types';
import { getPublicResearchProjects } from '../../server';
import { formatPeriod } from './research-list';

const cardClass = 'flex flex-col gap-4 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-5';

/** The public page of one research project. */
export async function ResearchDetailPage({ project }: { project: ResearchProject }) {
  const [locale, dictionary, all] = await Promise.all([
    getLocale(),
    getDictionary(),
    getPublicResearchProjects()
  ]);
  const t = dictionary.contentPage.research;
  const menu = dictionary.common.menu;
  const list = localePath(locale, 'science.projects');
  const title = pickText(project.title, locale);
  const field = pickText(project.field, locale);
  const host = pickText(project.hostOrganization, locale);
  const period = formatPeriod(project.startYear, project.endYear);
  // Related projects that are not public (or were removed) are left out.
  const related = project.related
    .map((id) => all.find((item) => item.id === id))
    .filter((item): item is ResearchProject => !!item);

  const crumbs = [
    { href: localePath(locale), label: menu.home.label },
    { href: localePath(locale, 'science'), label: menu.science.label },
    { href: list, label: t.breadcrumbProject }
  ];
  const info = [
    [t.code, project.code],
    [t.leader, project.leader],
    [t.host, host],
    [t.period, period],
    [t.field, field]
  ].filter(([, value]) => value);
  const meta = [project.code, period, host && `${t.host}: ${host}`].filter(Boolean);

  return (
    <>
      <div className='bg-vsta-bg-200 py-4'>
        <div className={cn(containerClass, 'flex flex-col gap-4')}>
          <nav aria-label={dictionary.contentPage.breadcrumb}>
            <ol className='flex flex-wrap items-center gap-2 text-[13px]/[1.5] text-vsta-fg-700'>
              {crumbs.map((crumb, index) => (
                <li key={crumb.href} className='flex items-center gap-2'>
                  {index > 0 && <span aria-hidden>/</span>}
                  <Link
                    href={crumb.href}
                    className={cn('rounded-[4px] hover:underline', focusRing)}
                  >
                    {crumb.label}
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <div className='flex flex-wrap gap-2'>
            <Badge variant={project.status === 'completed' ? 'dark' : 'valid'}>
              {t.statuses[project.status]}
            </Badge>
            {field && <Badge variant='valid'>{field}</Badge>}
          </div>
          <h1 className='text-3xl/[1.2] font-bold break-words text-vsta-fg-950 lg:text-[38px]/[1.2]'>
            {title}
          </h1>
          {meta.length > 0 && <p className='text-sm/[1.5] text-vsta-fg-700'>{meta.join(' · ')}</p>}
        </div>
      </div>

      <div
        className={cn(
          containerClass,
          'grid items-start gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:py-12'
        )}
      >
        <div className='flex flex-col gap-8'>
          {pickText(project.objective, locale) && (
            <section aria-labelledby='research-objective' className='flex flex-col gap-3'>
              <h2 id='research-objective' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {t.objective}
              </h2>
              <p className='text-[15px]/[1.65] break-words whitespace-pre-line text-vsta-fg-900'>
                {pickText(project.objective, locale)}
              </p>
            </section>
          )}

          {project.contents.length > 0 && (
            <section aria-labelledby='research-contents' className='flex flex-col gap-3'>
              <h2 id='research-contents' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {t.contents}
              </h2>
              <ul className='flex list-disc flex-col gap-2 pl-5 text-[15px]/[1.65] text-vsta-fg-900 marker:text-vsta-primary-600'>
                {project.contents.map((text, index) => (
                  <li key={index} className='break-words'>
                    {pickText(text, locale)}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {project.progress.length > 0 && (
            <section aria-labelledby='research-progress' className='flex flex-col gap-3'>
              <h2 id='research-progress' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {t.progress}
              </h2>
              <ul>
                {project.progress.map((row, index) => (
                  <li
                    key={index}
                    className='grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 border-t border-vsta-bg-300 py-4 text-sm/[1.5] last:border-b'
                  >
                    <span className='font-bold text-vsta-primary-800'>{row.year}</span>
                    <span className='break-words text-vsta-fg-900'>
                      {pickText(row.title, locale)}
                    </span>
                    <Badge variant={row.status === 'completed' ? 'valid' : 'expired'}>
                      {t.statuses[row.status]}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {project.pdfUrl && isPdfUrl(project.pdfUrl) && (
            <section aria-labelledby='research-file-preview' className='flex flex-col gap-3'>
              <h2 id='research-file-preview' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {t.viewFile}
              </h2>
              <iframe
                title={t.viewFile}
                src={getDocumentViewerUrl(project.pdfUrl)}
                className='min-h-[720px] w-full rounded-[8px] border border-vsta-bg-300 bg-white'
              />
            </section>
          )}
        </div>

        <aside className='flex flex-col gap-6'>
          <section aria-labelledby='research-info' className={cardClass}>
            <h2 id='research-info' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
              {t.info}
            </h2>
            <dl>
              {info.map(([label, value]) => (
                <div
                  key={label}
                  className='flex items-baseline justify-between gap-4 border-b border-vsta-bg-300 py-3 text-[13px]/[1.5]'
                >
                  <dt className='text-vsta-fg-700'>{label}</dt>
                  <dd className='text-right font-semibold break-words text-vsta-fg-950'>{value}</dd>
                </div>
              ))}
            </dl>
            <Link href={localePath(locale, 'contact')} className={cn(buttonStyles(), 'w-full')}>
              {t.contact}
              <Icons.arrowRight aria-hidden className='size-4' />
            </Link>
            {project.pdfUrl && (
              <div className='flex flex-wrap gap-3'>
                <a
                  href={project.pdfUrl}
                  download
                  className={cn(buttonStyles({ variant: 'link' }), 'w-fit')}
                >
                  {t.downloadPdf}
                  <Icons.download aria-hidden className='size-4' />
                </a>
                <a
                  href={getDocumentViewerUrl(project.pdfUrl)}
                  target='_blank'
                  rel='noreferrer'
                  className={cn(buttonStyles({ variant: 'outlineLight' }), 'w-fit')}
                >
                  {t.viewFile}
                  <Icons.eye aria-hidden className='size-4' />
                </a>
              </div>
            )}
          </section>

          {related.length > 0 && (
            <section aria-labelledby='research-related' className={cardClass}>
              <h2 id='research-related' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {t.related}
              </h2>
              <ul className='flex flex-col gap-3'>
                {related.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`${list}/${item.slug}`}
                      className={cn(
                        'rounded-[4px] text-sm/[1.5] font-medium break-words text-vsta-primary-700 hover:underline',
                        focusRing
                      )}
                    >
                      {pickText(item.title, locale)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

function isPdfUrl(url: string) {
  try {
    return /\.(pdf|docx)$/.test(new URL(url, 'http://localhost').pathname.toLowerCase());
  } catch {
    return false;
  }
}

function getDocumentViewerUrl(url: string) {
  return `/api/file-preview?url=${encodeURIComponent(url)}`;
}
