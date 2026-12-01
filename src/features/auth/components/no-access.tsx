'use client';

import { Button } from '@/components/ui/button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { signOut } from '../sign-out';

/** For an account without any permission, such as a member of the association. */
export function NoAccess({ email }: { email: string }) {
  const { t } = useDashboardI18n();

  return (
    <main className='flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center'>
      <h1 className='text-xl font-semibold'>{t.noAccess.title}</h1>
      <p className='text-muted-foreground max-w-md'>{t.noAccess.description}</p>
      <p className='text-sm font-medium break-all'>{email}</p>
      <Button onClick={() => signOut(t.layout.signOutFailed)}>{t.layout.signOut}</Button>
    </main>
  );
}
