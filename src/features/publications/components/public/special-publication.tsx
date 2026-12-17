import { isViewableUrl } from '@/lib/document-file';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { buttonStyles, focusRing } from '@/features/landing/components/primitives';
import { cn } from '@/lib/utils';
import type { Publication } from '../../api/types';
import { PublicationCover } from '../publication-cover';
import type { PublicationLabels } from './publication-card';

/**
 * The banner of a publication of kind `special`. Without an uploaded cover, its first figure
 * (such as "75 years") is set as the cover.
 */
export function SpecialPublication({
  publication,
  href,
  labels
}: {
  publication: Publication;
  /** Address of its detail page. */
  href: string;
  labels: PublicationLabels & { readBook: string; viewContents: string };
}) {
  const figure = publication.stats[0];

  return (
    <article className='flex flex-col gap-6 rounded-[8px] bg-vsta-primary-900 p-6 text-white sm:flex-row sm:items-center sm:gap-9 lg:p-9'>
      <Link href={href} tabIndex={-1} aria-hidden className='w-[132px] shrink-0'>
        {!publication.coverUrl && figure ? (
          <span className='flex aspect-[3/4] flex-col justify-end gap-1 rounded-[4px] bg-vsta-accent-400 p-3 text-vsta-primary-900'>
            <span className='text-2xl/[1.2] font-bold break-words'>{figure.value}</span>
            <span className='text-[10px]/[1.35] font-semibold tracking-[1.5px] break-words uppercase'>
              {figure.label}
            </span>
          </span>
        ) : (
          <PublicationCover
            url={publication.coverUrl}
            title=''
            kind={publication.kind}
            className='w-full text-lg'
          />
        )}
      </Link>
      <div className='flex min-w-0 flex-col gap-3'>
        <p className='text-xs/[1.4] font-semibold tracking-[2px] text-vsta-accent-400 uppercase'>
          {labels.kinds[publication.kind]}
        </p>
        <h2 className='text-xl/[1.3] font-bold break-words'>
          <Link href={href} className={cn('rounded-[4px] hover:underline', focusRing)}>
            {publication.title}
          </Link>
        </h2>
        {publication.description && (
          <p className='text-[13px]/[1.65] break-words text-white/85'>{publication.description}</p>
        )}
        <p className='flex flex-wrap gap-3'>
          <Link
            href={publication.pdfUrl && isViewableUrl(publication.pdfUrl) ? `${href}#reader` : href}
            className={buttonStyles({ variant: 'accent' })}
          >
            {publication.pdfUrl && isViewableUrl(publication.pdfUrl)
              ? labels.readBook
              : labels.viewDetail}
            <Icons.arrowRight aria-hidden className='size-4' />
          </Link>
          {publication.chapters.length > 0 && (
            <Link href={`${href}#contents`} className={buttonStyles({ variant: 'outlineLight' })}>
              {labels.viewContents}
              <Icons.arrowRight aria-hidden className='size-4' />
            </Link>
          )}
        </p>
      </div>
    </article>
  );
}
