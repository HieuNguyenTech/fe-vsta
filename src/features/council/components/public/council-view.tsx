import Link from 'next/link';
import { Icons } from '@/components/icons';
import { buttonStyles, Eyebrow } from '@/features/landing/components/primitives';
import type { Locale } from '@/i18n/config';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import type { CouncilPage, Localized } from '../../api/types';
import { ExpertRotator } from './expert-rotator';

/** The text in the language of the page; the other language's text when it was left empty. */
function pick(text: Localized, locale: Locale) {
  return text[locale] || Object.values(text).find(Boolean) || '';
}

const panel = 'rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50';

/** The body of the council page: the experts, a card with a button, and the consulting process. */
export async function CouncilView({ page }: { page: CouncilPage }) {
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);
  const t = dictionary.contentPage.council;

  return (
    <div className='flex flex-col gap-12'>
      {page.experts.length > 0 && (
        <section aria-labelledby='council-experts' className='flex flex-col gap-5'>
          <div className='flex flex-col gap-2'>
            <Eyebrow>{pick(page.expertsEyebrow, locale) || t.expertsEyebrow}</Eyebrow>
            <h2 id='council-experts' className='text-2xl/[1.3] font-bold text-vsta-fg-950'>
              {pick(page.expertsTitle, locale) || t.expertsTitle}
            </h2>
          </div>
          <div className={cn('grid items-start gap-4', 'lg:grid-cols-[minmax(0,1fr)_320px]')}>
            <ExpertRotator
              experts={page.experts.map((expert) => ({
                name: pick(expert.name, locale),
                field: pick(expert.field, locale),
                organization: pick(expert.organization, locale),
                avatarUrl: expert.avatarUrl
              }))}
              labels={{
                list: t.expertsTitle,
                groups: t.expertGroups,
                goTo: t.expertGroup,
                previous: t.expertPrevious,
                next: t.expertNext
              }}
            />

            <aside className='flex flex-col gap-3 rounded-[8px] bg-vsta-primary-500 p-6 text-white lg:sticky lg:top-24'>
              <p className='text-xs/[1.4] font-semibold tracking-[1px] text-vsta-accent-400 uppercase'>
                {t.asideEyebrow}
              </p>
              <h3 className='text-lg/[1.4] font-bold break-words'>{t.asideTitle}</h3>
              <p className='text-sm/[1.6] break-words text-white/85'>
                {interpolate(t.asideDescription, { count: page.experts.length })}
              </p>
              <Link
                href={localePath(locale, 'contact')}
                className={buttonStyles({ variant: 'accent', className: 'mt-1 w-fit' })}
              >
                {t.asideButton}
                <Icons.arrowRight aria-hidden className='size-4' />
              </Link>
            </aside>
          </div>
        </section>
      )}

      {page.steps.length > 0 && (
        <section aria-labelledby='council-process' className='flex flex-col gap-5'>
          <h2 id='council-process' className='text-2xl/[1.3] font-bold text-vsta-fg-950'>
            {pick(page.processTitle, locale) || t.processTitle}
          </h2>
          <ol className='grid gap-4 md:grid-cols-3'>
            {page.steps.map((step, index) => (
              <li key={index} className={cn(panel, 'flex items-start gap-4 p-5')}>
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
    </div>
  );
}
