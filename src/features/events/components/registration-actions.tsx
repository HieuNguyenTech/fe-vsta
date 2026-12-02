'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { ApiError } from '@/lib/api-client';
import { eventMutations, eventQueries } from '../api/queries';
import type { EventRegistration } from '../api/types';

/** Cancel, restore or delete one registration. */
export function RegistrationActions({ registration }: { registration: EventRegistration }) {
  const [confirm, setConfirm] = useState<'cancel' | 'delete' | null>(null);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const { id, eventId, name } = registration;
  const isRegistered = registration.status === 'registered';
  // The seats left of the event change too.
  const refresh = () => {
    setConfirm(null);
    return queryClient.invalidateQueries({ queryKey: eventQueries.all() });
  };
  const statusMutation = useMutation({
    ...eventMutations.setRegistrationStatus(),
    onSuccess: (_, { status }) =>
      toast.success(status === 'cancelled' ? t.registrations.cancelled : t.registrations.restored),
    // A restored registration needs seats, and the only one of its email.
    onError: (error) =>
      toast.error(
        error instanceof ApiError && error.status === 409
          ? t.registrations.restoreFailed
          : error.message
      ),
    onSettled: refresh
  });
  const deleteMutation = useMutation({
    ...eventMutations.deleteRegistration(),
    onSuccess: () => toast.success(t.registrations.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: refresh
  });

  return (
    <div className='flex items-center justify-end gap-1'>
      <LoadingButton
        variant='outline'
        size='sm'
        className='min-w-32'
        aria-label={`${isRegistered ? t.registrations.cancel : t.registrations.restore}: ${name}`}
        loading={statusMutation.isPending}
        onClick={() =>
          isRegistered
            ? setConfirm('cancel')
            : statusMutation.mutate({ eventId, id, status: 'registered' })
        }
      >
        {isRegistered ? t.registrations.cancel : t.registrations.restore}
      </LoadingButton>
      <Button
        variant='ghost'
        size='icon'
        aria-label={interpolate(t.common.deleteItem, { name })}
        onClick={() => setConfirm('delete')}
      >
        <Icons.trash className='h-4 w-4' />
      </Button>
      <AlertModal
        isOpen={confirm === 'cancel'}
        onClose={() => setConfirm(null)}
        onConfirm={() => statusMutation.mutate({ eventId, id, status: 'cancelled' })}
        loading={statusMutation.isPending}
        title={interpolate(t.registrations.confirmCancel, { name })}
        description={t.registrations.confirmCancelHint}
        confirmLabel={t.registrations.cancel}
      />
      <AlertModal
        isOpen={confirm === 'delete'}
        onClose={() => setConfirm(null)}
        onConfirm={() => deleteMutation.mutate({ eventId, id })}
        loading={deleteMutation.isPending}
        title={interpolate(t.common.confirmDelete, { name })}
        description={t.common.irreversible}
        confirmLabel={t.common.delete}
      />
    </div>
  );
}
