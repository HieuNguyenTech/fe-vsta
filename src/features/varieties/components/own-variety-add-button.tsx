'use client';

import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { VarietyFormDialog } from './variety-form-dialog';

/** Header action of the member's varieties page. */
export function OwnVarietyAddButton() {
  const { t } = useDashboardI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add aria-hidden className='size-4' />
        {t.varieties.add}
      </Button>
      {open && <VarietyFormDialog onClose={() => setOpen(false)} />}
    </>
  );
}
