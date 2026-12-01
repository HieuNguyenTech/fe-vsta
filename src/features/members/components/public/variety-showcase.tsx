'use client';

import { useState } from 'react';
import { Icons } from '@/components/icons';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog';
import { beVietnamPro } from '@/features/landing/font';
import { Badge, buttonStyles, Eyebrow, focusRing } from '@/features/landing/components/primitives';
import type { Variety } from '@/features/varieties/api/types';
import { useI18n } from '@/i18n/provider';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { cn } from '@/lib/utils';

/** Shown before "view all" is pressed. */
const FEATURED = 4;

/** `2021-05-12` -> `12/05/2021`. The date has no time, so no time zone applies. */
const formatDate = (value: string) => value.split('-').toReversed().join('/');

export function VarietyShowcase({ varieties, owner }: { varieties: Variety[]; owner: string }) {
  const {
    locale,
    t: { memberPage: t }
  } = useI18n();
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<Variety | null>(null);
  const [open, setOpen] = useState(false);
  const shown = showAll ? varieties : varieties.slice(0, FEATURED);

  return (
    <section className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-end justify-between gap-3'>
        <div className='flex flex-col gap-2'>
          <Eyebrow>{t.productsEyebrow}</Eyebrow>
          <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950'>{t.productsTitle}</h2>
        </div>
        {varieties.length > FEATURED && (
          <button
            type='button'
            aria-expanded={showAll}
            onClick={() => setShowAll(!showAll)}
            className={cn(buttonStyles({ variant: 'link' }), 'h-auto')}
          >
            {showAll ? t.showLess : t.viewAll}
            <Icons.arrowRight aria-hidden className='size-4' />
          </button>
        )}
      </div>

      <ul className='grid gap-3 sm:grid-cols-2'>
        {shown.map((variety) => (
          <li
            key={variety.id}
            className='flex flex-col gap-3 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4'
          >
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <Badge variant='valid'>{t.cropGroups[variety.cropGroup]}</Badge>
              <Badge variant={variety.form === 'self_declared' ? 'dark' : 'valid'}>
                {t.forms[variety.form]}
              </Badge>
            </div>
            <div>
              <h3 className='text-base font-bold break-words text-vsta-fg-950'>{variety.name}</h3>
              <p className='text-xs font-medium text-vsta-primary-700'>
                {t.code}: {variety.code}
              </p>
            </div>
            <dl className='grid grid-cols-2 gap-3 border-t border-vsta-bg-300 pt-3'>
              <Detail label={t.species} value={variety.species} />
              <Detail label={t.owner} value={owner} />
              <Detail label={t.year} value={variety.issuedOn?.slice(0, 4)} />
              <Detail label={t.region} value={variety.region} />
            </dl>
            <button
              type='button'
              aria-label={`${t.viewDetails}: ${variety.name}`}
              onClick={() => {
                setSelected(variety);
                setOpen(true);
              }}
              className={cn(buttonStyles({ variant: 'link' }), 'mt-auto h-auto w-fit')}
            >
              {t.viewDetails}
              <Icons.arrowRight aria-hidden className='size-4' />
            </button>
          </li>
        ))}
      </ul>

      {/* `selected` stays while the dialog closes, so it does not empty during the animation. */}
      <Dialog open={open} onOpenChange={setOpen}>
        {selected && (
          <DialogContent
            showCloseButton={false}
            // Portaled outside the page wrapper, so it states its own language and theme.
            lang={locale}
            className={cn(
              'vsta-scope vsta-print flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-[8px] bg-vsta-bg-50 p-0 text-vsta-fg-950 sm:max-w-[552px]',
              beVietnamPro.variable
            )}
          >
            <div className='flex flex-col gap-4 overflow-y-auto p-6'>
              <div className='flex items-start justify-between gap-4'>
                <div className='flex min-w-0 flex-col gap-2'>
                  <div className='flex flex-wrap gap-2'>
                    <Badge variant='valid'>{t.cropGroups[selected.cropGroup]}</Badge>
                    <Badge variant={selected.validity === 'valid' ? 'valid' : 'expired'}>
                      {t.validities[selected.validity]}
                    </Badge>
                  </div>
                  <DialogTitle className='text-2xl/[1.3] font-bold break-words'>
                    {selected.name}
                  </DialogTitle>
                  <DialogDescription className='text-xs font-medium text-vsta-primary-700'>
                    {t.code}: {selected.code}
                  </DialogDescription>
                </div>
                <DialogClose
                  aria-label={t.close}
                  className={cn(
                    'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-vsta-bg-100 hover:bg-vsta-bg-200 print:hidden',
                    focusRing
                  )}
                >
                  <Icons.close aria-hidden className='size-4' />
                </DialogClose>
              </div>
              <dl className='grid gap-x-6 sm:grid-cols-2'>
                {[
                  [t.varietyName, selected.name],
                  [t.codeNumber, selected.code],
                  [t.cropSpecies, selected.species],
                  [t.form, t.forms[selected.form]],
                  [t.owner, owner],
                  [t.author, selected.author],
                  [t.decisionNumber, selected.decisionNumber],
                  [t.issuedOn, selected.issuedOn && formatDate(selected.issuedOn)],
                  [t.growthDuration, selected.growthDuration],
                  [t.averageYield, selected.averageYield],
                  [t.region, selected.region],
                  [t.status, t.validities[selected.validity]]
                ].map(([label, value]) => (
                  <div key={label} className='border-b border-vsta-bg-300 py-2.5'>
                    <Detail label={label ?? ''} value={value} large />
                  </div>
                ))}
              </dl>
            </div>
            <div className='flex flex-wrap items-center justify-end gap-4 bg-vsta-bg-100 p-4 print:hidden'>
              <button
                type='button'
                onClick={() => window.print()}
                className={buttonStyles({ variant: 'link' })}
              >
                {t.print}
                <Icons.arrowRight aria-hidden className='size-4' />
              </button>
              {selected.documentName && (
                <a
                  // Public once the variety is approved, so it comes straight from the backend.
                  href={`${PUBLIC_BACKEND_URL}/varieties/${selected.id}/document`}
                  className={buttonStyles()}
                >
                  {t.download}
                  <Icons.arrowRight aria-hidden className='size-4' />
                </a>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

function Detail({ label, value, large }: { label: string; value?: string; large?: boolean }) {
  return (
    <div className='min-w-0'>
      <dt className='text-xs text-vsta-fg-600'>{label}</dt>
      <dd className={cn('break-words text-vsta-fg-950', large ? 'text-sm' : 'text-[13px]')}>
        {value || '—'}
      </dd>
    </div>
  );
}
