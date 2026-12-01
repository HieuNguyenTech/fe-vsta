'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { StatsErrorAlert } from '@/features/overview/components/stats-error';
import { useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';
import * as Sentry from '@sentry/nextjs';

export default function AreaStatsError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  const {
    t: { overview: t }
  } = useDashboardI18n();
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  // Defer the refresh until the next render phase so React settles pending states first
  const retry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <StatsErrorAlert
      message={interpolate(t.areaError, { message: error.message })}
      action={
        <>
          <Button variant='outline' size='sm' onClick={retry} disabled={isPending}>
            {isPending ? (
              <>
                <Icons.spinner className='mr-2 h-4 w-4 animate-spin' aria-hidden='true' />
                {t.retrying}
              </>
            ) : (
              t.tryAgain
            )}
          </Button>
          <span role='status' aria-live='polite' className='sr-only'>
            {isPending ? t.retrying : ''}
          </span>
        </>
      }
    />
  );
}
