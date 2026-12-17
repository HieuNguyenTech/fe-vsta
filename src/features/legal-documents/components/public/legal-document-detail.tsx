import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Badge, containerClass, focusRing } from '@/features/landing/components/primitives';
import { DocumentViewer } from '@/components/document-viewer';
import { isViewableUrl } from '@/lib/document-file';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import type { LegalDocument } from '../../api/types';
import { formatLegalDate } from '../../format';
import { getPublicLegalDocuments } from '../../server';

const cardClass = 'flex flex-col gap-4 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-5';

/** The public page of one legal document: its attributes, files, guiding and reference documents. */
export async function LegalDocumentDetailPage({ document }: { document: LegalDocument }) {
  const [locale, dictionary, all] = await Promise.all([
    getLocale(),
    getDictionary(),
    getPublicLegalDocuments()
  ]);
  const t = dictionary.contentPage.legal;
  const menu = dictionary.common.menu;
  const list = localePath(locale, 'legal.library');
  const related = document.related
    .map((id) => all.find((item) => item.id === id))
    .filter((item): item is LegalDocument => !!item);

  // The PDF is the faithful copy; the Word file is shown when there is no PDF.
  const readable = [document.pdfUrl, document.wordUrl].find((url) => url && isViewableUrl(url));

  const crumbs = [
    { href: localePath(locale), label: menu.home.label },
    { href: localePath(locale, 'legal'), label: menu.legal.label },
    { href: list, label: t.breadcrumbDocument }
  ];
  const attributes = [
    [t.number, document.number || '—'],
    [t.type, t.types[document.type]],
    [t.issuer, document.issuer || '—'],
    [t.issuedDate, formatLegalDate(document.issuedDate)],
    [t.effectiveDate, formatLegalDate(document.effectiveDate)],
    [t.status, t.statuses[document.status]]
  ] as const;
  const meta = [
    document.number && `${t.number} ${document.number}`,
    [
      document.issuer,
      document.issuedDate && `${t.issuedBy} ${formatLegalDate(document.issuedDate)}`
    ]
      .filter(Boolean)
      .join(' '),
    document.effectiveDate && `${t.effectiveFrom} ${formatLegalDate(document.effectiveDate)}`
  ].filter(Boolean);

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
            <Badge variant='valid'>{t.types[document.type]}</Badge>
            <Badge variant={document.status === 'effective' ? 'valid' : 'expired'}>
              {t.statuses[document.status]}
            </Badge>
          </div>
          <h1 className='text-3xl/[1.2] font-bold break-words text-vsta-fg-950 lg:text-[38px]/[1.2]'>
            {document.title}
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
          <section aria-labelledby='legal-attributes' className='flex flex-col gap-3'>
            <h2 id='legal-attributes' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
              {t.attributes}
            </h2>
            <dl className='grid gap-x-8 sm:grid-cols-2'>
              {attributes.map(([label, value]) => (
                <div
                  key={label}
                  className='flex items-baseline justify-between gap-4 border-b border-vsta-bg-300 py-3 text-[13px]/[1.5]'
                >
                  <dt className='text-vsta-fg-700'>{label}</dt>
                  <dd className='text-right font-semibold text-vsta-fg-950'>{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {document.scope && (
            <section aria-labelledby='legal-scope' className='flex flex-col gap-3'>
              <h2 id='legal-scope' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {t.scope}
              </h2>
              <p className='text-[15px]/[1.65] break-words whitespace-pre-line text-vsta-fg-900'>
                {document.scope}
              </p>
            </section>
          )}

          {document.outline.length > 0 && (
            <section aria-labelledby='legal-outline' className='flex flex-col gap-3'>
              <h2 id='legal-outline' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {t.outline}
              </h2>
              <ul>
                {document.outline.map((row, index) => (
                  <li
                    key={index}
                    className='grid grid-cols-[88px_minmax(0,1fr)] gap-4 border-t border-vsta-bg-300 py-4 text-sm/[1.5] last:border-b'
                  >
                    <span className='font-bold text-vsta-primary-800'>{row.label}</span>
                    <span className='break-words text-vsta-fg-900'>{row.title}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {readable && (
            <section aria-labelledby='legal-reader' className='flex flex-col gap-3'>
              <h2 id='legal-reader' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {dictionary.contentPage.viewFile}
              </h2>
              <DocumentViewer
                url={readable}
                title={document.title}
                className='rounded-[8px] border border-vsta-bg-300'
              />
            </section>
          )}
        </div>

        <aside className='flex flex-col gap-6'>
          {(document.pdfUrl || document.wordUrl) && (
            <section aria-labelledby='legal-download' className={cardClass}>
              <h2 id='legal-download' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {t.download}
              </h2>
              <ul className='flex flex-col gap-3'>
                {document.pdfUrl && (
                  <li>
                    <DownloadRow
                      href={document.pdfUrl}
                      icon={<Icons.fileTypePdf aria-hidden className='size-6' />}
                      title={t.downloadPdf}
                      format='PDF'
                      primary
                    />
                  </li>
                )}
                {document.wordUrl && (
                  <li>
                    <DownloadRow
                      href={document.wordUrl}
                      icon={<Icons.fileTypeDoc aria-hidden className='size-6' />}
                      title={t.downloadWord}
                      format='DOC / DOCX'
                    />
                  </li>
                )}
              </ul>
            </section>
          )}

          {related.length > 0 && (
            <section aria-labelledby='legal-related' className={cardClass}>
              <h2 id='legal-related' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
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
                      {item.number ? `${item.title} (${item.number})` : item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {document.references.length > 0 && (
            <section aria-labelledby='legal-references' className={cardClass}>
              <h2 id='legal-references' className='text-lg/[1.4] font-bold text-vsta-fg-950'>
                {t.references}
              </h2>
              <ul className='flex flex-col gap-3'>
                {document.references.map((reference, index) => (
                  <li key={index}>
                    <a
                      href={reference.url}
                      target='_blank'
                      rel='noopener noreferrer'
                      className={cn(
                        'rounded-[4px] text-sm/[1.5] font-medium break-words text-vsta-primary-700 hover:underline',
                        focusRing
                      )}
                    >
                      {reference.title}
                    </a>
                  </li>
                ))}
              </ul>
              <p className='text-xs/[1.5] text-vsta-fg-700'>{t.referencesNote}</p>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

/** One file to download: a tile with the file type, its name, and a download mark at the end. */
function DownloadRow({
  href,
  icon,
  title,
  format,
  primary
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  format: string;
  primary?: boolean;
}) {
  return (
    <a
      href={href}
      target='_blank'
      rel='noreferrer'
      className={cn(
        'group flex items-center gap-3 rounded-[8px] border p-3 transition-colors',
        primary
          ? 'border-vsta-primary-600 bg-vsta-primary-600 text-white hover:bg-vsta-primary-700'
          : 'border-vsta-bg-300 bg-vsta-bg-50 text-vsta-fg-950 hover:border-vsta-primary-400 hover:bg-vsta-primary-100',
        focusRing
      )}
    >
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-[6px]',
          primary ? 'bg-white/15 text-white' : 'bg-vsta-primary-100 text-vsta-primary-800'
        )}
      >
        {icon}
      </span>
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='text-sm/[1.4] font-semibold'>{title}</span>
        <span className={cn('text-xs/[1.4]', primary ? 'text-white/80' : 'text-vsta-fg-700')}>
          {format}
        </span>
      </span>
      <Icons.download
        aria-hidden
        className='size-5 shrink-0 transition-transform group-hover:translate-y-0.5'
      />
    </a>
  );
}
