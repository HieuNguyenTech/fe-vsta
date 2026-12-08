'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { publishingMutations } from '../api/queries';
import type { PublishingType, RecordSchedule } from '../api/types';

const pad = (value: number) => String(value).padStart(2, '0');

/** `YYYY-MM-DDTHH:mm` in local time, as the date input reads it. */
function toInput(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** The start of the next minute: the earliest time to schedule. */
const nextMinute = () => new Date((Math.floor(Date.now() / 60_000) + 1) * 60_000);

const COMPLETE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

type ScheduleDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: PublishingType;
  targetId: string;
  name: string;
  schedule?: RecordSchedule | null;
  /** For a member, on their own approved record. */
  portal?: boolean;
};

/** Picks when a record goes public, which the backend does at that time. */
export function ScheduleDialog({
  open,
  onOpenChange,
  type,
  targetId,
  name,
  schedule = null,
  portal = false
}: ScheduleDialogProps) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const initial = schedule && schedule.status !== 'failed' ? toInput(schedule.runAt) : '';
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  // The dialog mounts on each opening, so "now" is when it opened.
  const [minDate] = useState(nextMinute);
  const save = useMutation({
    ...publishingMutations.save(),
    onSuccess: () => {
      toast.success(t.publishing.saved);
      onOpenChange(false);
    },
    onError: (failure) => toast.error(failure.message),
    // The lists of every kind show the schedule of their records.
    onSettled: () => queryClient.invalidateQueries()
  });

  const submit = () => {
    let runAt: string | null = null;
    if (value) {
      const date = new Date(value);
      // A time left as it was may have just passed; only a new one must be ahead.
      if (
        !COMPLETE.test(value) ||
        Number.isNaN(date.getTime()) ||
        (value !== initial && date.getTime() <= Date.now())
      ) {
        return setError(t.publishing.mustBeFuture);
      }
      runAt = date.toISOString();
    }
    setError(null);
    save.mutate({ type, targetId, portal, current: schedule, runAt });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t.publishing.title}</DialogTitle>
          <DialogDescription>{interpolate(t.publishing.description, { name })}</DialogDescription>
        </DialogHeader>
        <form
          className='flex flex-col gap-4'
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          {schedule?.status === 'failed' && (
            <p role='alert' className='text-destructive text-sm'>
              {interpolate(t.publishing.failedHint, { error: schedule.lastError })}
            </p>
          )}
          <Field>
            <FieldLabel htmlFor='schedule-publish'>{t.publishing.publishAt}</FieldLabel>
            <div className='flex gap-2'>
              <DateInput
                id='schedule-publish'
                withTime
                value={value}
                onValueChange={(next) => {
                  setValue(next);
                  setError(null);
                }}
                // From the next minute: the past cannot be picked.
                minDate={minDate}
                groupClassName='flex-1'
              />
              {value && (
                <Button type='button' variant='ghost' onClick={() => setValue('')}>
                  {t.form.datePicker.clear}
                </Button>
              )}
            </div>
          </Field>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter>
            <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
              {t.common.cancel}
            </Button>
            <LoadingButton type='submit' loading={save.isPending}>
              {t.publishing.save}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
