import { fileFormat, isViewableUrl } from '@/lib/document-file';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { focusRing } from '@/features/landing/components/primitives';
import { interpolate } from '@/i18n/format';
import { cn } from '@/lib/utils';
import type { Publication } from '../../api/types';
import type { PublicationKind } from '../../kinds';
import { PublicationCover } from '../publication-cover';

export type PublicationLabels = {
  kinds: Record<PublicationKind, string>;
  /** `{count} trang` */
  pages: string;
  readOnline: string;
  /** `Tải {format}` */
  downloadPdf: string;
  viewDetail: string;
};

const linkClass = cn(
  'inline-flex items-center gap-1.5 rounded-[4px] text-sm/[1.4] font-semibold text-vsta-primary-700 hover:underline',
  focusRing
);

/** One publication of the list: its cover, what it is, and the ways to read it. */
export function PublicationCard({
  publication,
  href,
  labels
}: {
  publication: Publication;
  /** Address of its detail page. */
  href: string;
  labels: PublicationLabels;
}) {
  const meta = [
    labels.kinds[publication.kind],
    publication.year,
    publication.pageCount ? interpolate(labels.pages, { count: publication.pageCount }) : null
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <article className='flex gap-4 rounded-[8px] border border-vsta-bg-300 bg-white p-4 text-[13px]'>
      <Link href={href} tabIndex={-1} aria-hidden className='w-[62px] shrink-0 self-start'>
        <PublicationCover
          url={publication.coverUrl}
          title=''
          kind={publication.kind}
          className='w-full text-[11px]'
        />
      </Link>
      <div className='flex min-w-0 flex-col gap-2'>
        <h3 className='text-base/[1.4] font-bold break-words text-vsta-fg-950'>
          <Link href={href} className={cn('rounded-[4px] hover:underline', focusRing)}>
            {publication.title}
          </Link>
        </h3>
        <p className='text-vsta-fg-700'>{meta}</p>
        <p className='flex flex-wrap gap-x-5 gap-y-1'>
          {publication.pdfUrl ? (
            <>
              {isViewableUrl(publication.pdfUrl) && (
                <Link href={`${href}#reader`} className={linkClass}>
                  {labels.readOnline}
                  <Icons.arrowRight aria-hidden className='size-3.5' />
                </Link>
              )}
              {publication.pdfUrl && (
                <a href={publication.pdfUrl} target='_blank' rel='noreferrer' className={linkClass}>
                  {interpolate(labels.downloadPdf, { format: fileFormat(publication.pdfUrl) })}
                  <Icons.arrowRight aria-hidden className='size-3.5' />
                </a>
              )}
            </>
          ) : (
            <Link href={href} className={linkClass}>
              {labels.viewDetail}
              <Icons.arrowRight aria-hidden className='size-3.5' />
            </Link>
          )}
        </p>
      </div>
    </article>
  );
}
