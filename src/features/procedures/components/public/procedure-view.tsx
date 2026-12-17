import Link from 'next/link';
import { Icons } from '@/components/icons';
import { buttonStyles, focusRing } from '@/features/landing/components/primitives';
import type { Locale } from '@/i18n/config';
import { DocumentViewer } from '@/components/document-viewer';
import { isViewableUrl } from '@/lib/document-file';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import type { Localized, ProcedurePage } from '../../api/types';

/** The text in the language of the page; the other language's text when it was left empty. */
function pick(text: Localized, locale: Locale) {
  return text[locale] || Object.values(text).find(Boolean) || '';
}

/** A path of the website is followed in place; any other address opens in a new tab. */
function ProcedureLink({
  href,
  className,
  children
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return href.startsWith('/') ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} target='_blank' rel='noopener noreferrer' className={className}>
      {children}
    </a>
  );
}

const panel = 'rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50';

/** The body of a procedure page: facts, numbered steps, the documents to prepare, a call to action. */
export async function ProcedureView({ page }: { page: ProcedurePage }) {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  const t = dictionary.contentPage.procedure;
  const { callout } = page;
  const calloutTitle = pick(callout.title, locale);
  const calloutUrl = pick(callout.buttonUrl, locale);
  const calloutLabel = pick(callout.buttonLabel, locale);

  return (
    <div className='flex flex-col gap-10'>
      {page.infoCards.length > 0 && (
        <dl className='grid gap-4 md:grid-cols-2'>
          {page.infoCards.map((card, index) => (
            <div key={index} className={cn(panel, 'flex flex-col gap-2 p-5')}>
              <dt className='text-xs/[1.4] font-bold tracking-[1px] text-vsta-primary-800 uppercase'>
                {pick(card.label, locale)}
              </dt>
              <dd className='text-[15px]/[1.6] break-words whitespace-pre-line text-vsta-fg-900'>
                {pick(card.value, locale)}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {page.steps.length > 0 && (
        <section aria-labelledby='procedure-steps' className='flex flex-col gap-4'>
          <h2 id='procedure-steps' className='text-2xl/[1.3] font-bold text-vsta-fg-950'>
            {pick(page.stepsTitle, locale) || t.stepsTitle}
          </h2>
          <ol className='flex flex-col gap-3'>
            {page.steps.map((step, index) => (
              <li key={index} className={cn(panel, 'flex items-start gap-4 p-4 lg:p-5')}>
                <span
                  aria-hidden
                  className='flex size-8 shrink-0 items-center justify-center rounded-full bg-vsta-primary-800 text-sm font-bold text-white'
                >
                  {index + 1}
                </span>
                <div className='flex min-w-0 flex-col gap-1'>
                  <h3 className='text-base/[1.4] font-bold break-words text-vsta-fg-950'>
                    {pick(step.title, locale)}
                  </h3>
                  {pick(step.description, locale) && (
                    <p className='text-sm/[1.6] break-words whitespace-pre-line text-vsta-fg-700'>
                      {pick(step.description, locale)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {page.files.length > 0 && (
        <section aria-labelledby='procedure-files' className='flex flex-col gap-4'>
          <h2 id='procedure-files' className='text-2xl/[1.3] font-bold text-vsta-fg-950'>
            {pick(page.filesTitle, locale) || t.filesTitle}
          </h2>
          <ul className='flex flex-col gap-3'>
            {page.files.map((file, index) => {
              const url = pick(file.url, locale);
              return (
                <li
                  key={index}
                  className={cn(panel, 'flex flex-wrap items-center gap-4 px-4 py-3 lg:px-5')}
                >
                  <Icons.forms aria-hidden className='size-5 shrink-0 text-vsta-primary-800' />
                  <div className='flex min-w-0 flex-1 flex-col'>
                    <h3 className='text-[15px]/[1.4] font-bold break-words text-vsta-fg-950'>
                      {pick(file.title, locale)}
                    </h3>
                    {pick(file.description, locale) && (
                      <p className='text-[13px]/[1.5] break-words text-vsta-fg-700'>
                        {pick(file.description, locale)}
                      </p>
                    )}
                  </div>
                  {url && (
                    <ProcedureLink
                      href={url}
                      className={cn(
                        buttonStyles({ variant: 'link' }),
                        'shrink-0 rounded-[4px]',
                        focusRing
                      )}
                    >
                      {t.downloadTemplate}
                      <Icons.arrowRight aria-hidden className='size-4' />
                    </ProcedureLink>
                  )}
                  {url && isViewableUrl(url) && (
                    <details className='w-full'>
                      <summary
                        className={cn(
                          'w-fit cursor-pointer rounded-[4px] text-sm font-semibold text-vsta-primary-700',
                          focusRing
                        )}
                      >
                        {dictionary.contentPage.viewFile}
                      </summary>
                      <DocumentViewer
                        url={url}
                        title={pick(file.title, locale)}
                        className='mt-3 rounded-[8px] border border-vsta-bg-300'
                      />
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {calloutTitle && (
        <section className='flex flex-col gap-4 rounded-[8px] bg-vsta-primary-500 p-6 text-white sm:flex-row sm:items-center sm:justify-between lg:px-8'>
          <div className='flex min-w-0 flex-col gap-1'>
            <h2 className='text-xl/[1.3] font-bold break-words'>{calloutTitle}</h2>
            {pick(callout.description, locale) && (
              <p className='text-sm/[1.6] break-words text-white/85'>
                {pick(callout.description, locale)}
              </p>
            )}
          </div>
          {calloutUrl && calloutLabel && (
            <ProcedureLink
              href={calloutUrl}
              className={buttonStyles({ variant: 'accent', className: 'shrink-0' })}
            >
              {calloutLabel}
              <Icons.arrowRight aria-hidden className='size-4' />
            </ProcedureLink>
          )}
        </section>
      )}
    </div>
  );
}
