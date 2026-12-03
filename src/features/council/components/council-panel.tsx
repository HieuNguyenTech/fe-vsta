'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { LOCALES } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { councilQueries } from '../api/queries';
import { CouncilFormDialog } from './council-form-dialog';

/** The council page of the science section: a fixed page whose content is filled in here. */
export function CouncilPanel() {
  const [editOpen, setEditOpen] = useState(false);
  const page = useQuery(councilQueries.detail());
  const { t } = useDashboardI18n();

  function summary() {
    if (page.isPending) return '…';
    if (page.isError) return page.error.message;
    if (!page.data.updatedAt) return t.pageContent.notWritten;
    return interpolate(t.council.counts, {
      experts: page.data.experts.length,
      steps: page.data.steps.length
    });
  }

  return (
    <div className='flex flex-wrap items-center gap-4 rounded-lg border p-4'>
      <div className='min-w-0 flex-1'>
        <p className='font-medium'>{t.council.name}</p>
        <p role={page.isError ? 'alert' : undefined} className='text-muted-foreground text-sm'>
          {summary()}
        </p>
        <div className='text-muted-foreground mt-1 flex flex-col text-xs'>
          {LOCALES.map((item) => (
            <span key={item}>{localePath(item, 'science.council')}</span>
          ))}
        </div>
      </div>
      <Button
        variant='outline'
        // The form starts from the saved content, so it waits for it.
        disabled={!page.data}
        onClick={() => setEditOpen(true)}
      >
        <Icons.edit className='mr-2 h-4 w-4' /> {t.council.edit}
      </Button>
      {/* Mounted on demand, so the form always starts from the latest data. */}
      {editOpen && page.data && (
        <CouncilFormDialog page={page.data} open={editOpen} onOpenChange={setEditOpen} />
      )}
    </div>
  );
}
