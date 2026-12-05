'use client';

import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { MemberFormDialog } from './member-form-dialog';

/** Lets the office add a member without an application. */
export function AddMemberButton() {
  const { t } = useDashboardI18n();
  const { can } = useAuth();
  const [open, setOpen] = useState(false);

  if (!can(PERMISSIONS.memberManage)) return null;

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add aria-hidden className='size-4' />
        {t.members.add}
      </Button>
      {/* Mounted while open, so every opening starts with an empty form. */}
      {open && <MemberFormDialog onClose={() => setOpen(false)} />}
    </>
  );
}
