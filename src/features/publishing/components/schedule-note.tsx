'use client';

import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { RecordSchedule } from '../api/types';

/** The planned publishing of a record, under its public state. Nothing when none is planned. */
export function ScheduleNote({ schedule }: { schedule?: RecordSchedule | null }) {
  const { locale, t } = useDashboardI18n();
  if (!schedule) return null;
  if (schedule.status === 'failed') {
    return (
      <p className='text-destructive mt-1 text-xs' title={schedule.lastError}>
        {t.publishing.failed}
      </p>
    );
  }
  const time = new Date(schedule.runAt).toLocaleString(LOCALE_TAGS[locale], {
    dateStyle: 'short',
    timeStyle: 'short'
  });

  return (
    <p className='text-muted-foreground mt-1 text-xs tabular-nums'>
      {t.publishing.publishLabel}: {time}
    </p>
  );
}
