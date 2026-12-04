import Link from 'next/link';
import { Icons } from '@/components/icons';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { getHomeLegalDocuments } from '../server';
import { Badge, buttonStyles, containerClass, SectionHeading } from './primitives';

const SHOWN = 4;

export async function LookupLegal() {
  const [locale, t, all] = await Promise.all([
    getLocale(),
    getDictionary(),
    getHomeLegalDocuments()
  ]);
  // The newest first; a document without an issue date goes last.
  const documents = (all ?? [])
    .toSorted((a, b) => (b.issuedDate ?? '').localeCompare(a.issuedDate ?? ''))
    .slice(0, SHOWN);
  const statusText = {
    effective: t.home.legal.inForce,
    pending: t.home.legal.pending,
    expired: t.home.legal.expired
  };

  return (
    <section id='phap-luat' className='scroll-mt-[74px] bg-vsta-bg-200 py-14'>
      <div className={cn(containerClass, 'flex flex-col gap-6 lg:gap-8')}>
        <SectionHeading
          eyebrow={t.home.legal.eyebrow}
          title={t.home.legal.title}
          description={t.home.legal.description}
          linkLabel={t.common.viewAll}
          linkHref={localePath(locale, 'legal')}
        />
        <div className='overflow-hidden rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50'>
          <div className='flex items-center justify-between gap-2 bg-vsta-secondary-50 px-4 py-3 lg:px-6 lg:py-4'>
            <h3 className='text-base/[1.4] font-bold text-vsta-fg-950'>{t.home.legal.current}</h3>
            <Link
              href={localePath(locale, 'legal.library')}
              className={cn(buttonStyles({ variant: 'link' }), 'max-lg:hidden')}
            >
              {t.home.legal.library}
              <Icons.arrowRight className='size-4' />
            </Link>
          </div>
          {documents.length === 0 && (
            <p className='border-t border-vsta-bg-200 p-6 text-center text-[15px]/[1.6] text-vsta-fg-700'>
              {all ? t.home.legal.empty : t.home.legal.unavailable}
            </p>
          )}
          <ul>
            {documents.map((doc, index) => (
              // Only the first three documents are shown on mobile.
              <li
                key={doc.id}
                className={cn('border-t border-vsta-bg-200', index > 2 && 'max-lg:hidden')}
              >
                {/* Mobile stacks number, title, badge; desktop puts the badge beside the number. */}
                <Link
                  href={`${localePath(locale, 'legal.library')}/${doc.slug}`}
                  className='grid gap-1.5 px-4 py-3 outline-none hover:bg-vsta-bg-100 focus-visible:bg-vsta-bg-100 lg:grid-cols-[1fr_auto] lg:items-center lg:px-6 lg:py-3.5'
                >
                  <span className='text-[13px]/[1.5] font-medium text-vsta-primary-700'>
                    {t.contentPage.legal.types[doc.type]} · {doc.number}
                  </span>
                  <span className='text-sm/[1.6] text-vsta-fg-900 lg:col-span-2 lg:text-[15px]/[1.6]'>
                    {doc.title}
                  </span>
                  <span className='lg:col-start-2 lg:row-start-1'>
                    <Badge variant={doc.status === 'effective' ? 'valid' : 'expired'}>
                      {statusText[doc.status]}
                    </Badge>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
