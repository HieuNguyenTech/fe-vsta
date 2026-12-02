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
import { Badge, buttonStyles, focusRing } from '@/features/landing/components/primitives';
import { beVietnamPro } from '@/features/landing/font';
import { PUBLIC_BACKEND_URL } from '@/lib/backend-url';
import { cn } from '@/lib/utils';
import type { Variety } from '../../api/types';
import { VarietyFileViewer } from '../variety-file-viewer';

/** The words of the dialog, in the language of the page. */
export type VarietyDetailLabels = {
  viewDetails: string;
  close: string;
  code: string;
  varietyName: string;
  codeNumber: string;
  cropSpecies: string;
  form: string;
  owner: string;
  author: string;
  decisionNumber: string;
  issuedOn: string;
  growthDuration: string;
  averageYield: string;
  region: string;
  status: string;
  viewFile: string;
  download: string;
  forms: Record<Variety['form'], string>;
  validities: Record<Variety['validity'], string>;
};

/** `2021-05-12` -> `12/05/2021`. The date has no time, so no time zone applies. */
const formatDate = (value: string) => value.split('-').toReversed().join('/');

/** A button that opens everything known about one variety. */
export function VarietyDetailButton({
  variety,
  labels: t,
  locale
}: {
  variety: Variety;
  labels: VarietyDetailLabels;
  locale: string;
}) {
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState(false);
  const rows: [string, string | undefined][] = [
    [t.varietyName, variety.name],
    [t.codeNumber, variety.code],
    [t.cropSpecies, variety.species],
    [t.form, t.forms[variety.form]],
    [t.owner, variety.ownerName],
    [t.author, variety.author],
    [t.decisionNumber, variety.decisionNumber],
    [t.issuedOn, variety.issuedOn && formatDate(variety.issuedOn)],
    [t.growthDuration, variety.growthDuration],
    [t.averageYield, variety.averageYield],
    [t.region, variety.region],
    [t.status, t.validities[variety.validity]]
  ];

  return (
    <>
      <button
        type='button'
        aria-label={`${t.viewDetails}: ${variety.name}`}
        onClick={() => setOpen(true)}
        className={cn(
          'inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-vsta-primary-500 px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap text-vsta-primary-700 hover:bg-vsta-primary-100',
          focusRing
        )}
      >
        {t.viewDetails}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          // Portaled outside the page wrapper, so it states its own language and theme.
          lang={locale}
          className={cn(
            'vsta-scope vsta-print flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden rounded-[8px] bg-vsta-bg-50 p-0 text-vsta-fg-950 sm:max-w-[800px]',
            beVietnamPro.variable
          )}
        >
          <div className='flex flex-col gap-4 overflow-y-auto p-6'>
            <div className='flex items-start justify-between gap-4'>
              <div className='flex min-w-0 flex-col gap-2'>
                <div className='flex flex-wrap gap-2'>
                  {variety.categoryName && <Badge variant='valid'>{variety.categoryName}</Badge>}
                  <Badge variant={variety.validity === 'valid' ? 'valid' : 'expired'}>
                    {t.validities[variety.validity]}
                  </Badge>
                </div>
                <DialogTitle className='text-2xl/[1.3] font-bold break-words'>
                  {variety.name}
                </DialogTitle>
                <DialogDescription className='text-xs font-medium text-vsta-primary-700'>
                  {t.code}: {variety.code}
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
              {rows.map(([label, value]) => (
                <div key={label} className='border-b border-vsta-bg-300 py-2.5'>
                  <dt className='text-xs text-vsta-fg-600'>{label}</dt>
                  <dd className='text-sm break-words text-vsta-fg-950'>{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className='flex flex-wrap items-center justify-end gap-4 bg-vsta-bg-100 p-4 print:hidden'>
            {variety.documentName && (
              <button
                type='button'
                onClick={() => setViewing(true)}
                className={buttonStyles({ variant: 'link' })}
              >
                {t.viewFile}
                <Icons.arrowRight aria-hidden className='size-4' />
              </button>
            )}
            {variety.documentName && (
              <a
                href={`${PUBLIC_BACKEND_URL}/products/${variety.id}/document`}
                className={buttonStyles()}
              >
                {t.download}
                <Icons.arrowRight aria-hidden className='size-4' />
              </a>
            )}
          </div>
        </DialogContent>
      </Dialog>
      {viewing && variety.documentName && (
        <VarietyFileViewer
          url={`/api/backend/products/${variety.id}/document`}
          name={variety.documentName}
          onClose={() => setViewing(false)}
        />
      )}
    </>
  );
}
