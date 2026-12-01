'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { varietyMutations, varietyQueries } from '../api/queries';
import type { ReviewedVariety } from '../api/types';
import { VarietyStatusBadge } from './variety-status-badge';

export function VarietyReviewSheet({
  variety,
  onClose
}: {
  variety: ReviewedVariety;
  onClose: () => void;
}) {
  const { t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.varietyManage);
  const queryClient = useQueryClient();
  const [reason, setReason] = useState(variety.rejectReason ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handlers = {
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: varietyQueries.all() })
  };
  const review = useMutation({
    ...varietyMutations.review(),
    ...handlers,
    onSuccess: (_, { status }) => {
      toast.success(status === 'approved' ? t.varieties.approved : t.varieties.rejected);
      onClose();
    }
  });
  const remove = useMutation({
    ...varietyMutations.delete(),
    ...handlers,
    onSuccess: () => {
      toast.success(t.varieties.deleted);
      onClose();
    }
  });
  const busy = review.isPending || remove.isPending;
  const decide = (status: 'approved' | 'rejected') =>
    review.mutate({
      id: variety.id,
      revision: variety.revision,
      status,
      rejectReason: status === 'rejected' ? reason : undefined
    });

  const labels = t.varieties.fields;
  const details: [string, string | undefined][] = [
    [t.varieties.owner, variety.ownerName],
    [labels.code, variety.code],
    [labels.cropGroup, t.varieties.cropGroups[variety.cropGroup]],
    [labels.species, variety.species],
    [labels.form, t.varieties.forms[variety.form]],
    [labels.validity, t.varieties.validities[variety.validity]],
    [labels.author, variety.author],
    [labels.decisionNumber, variety.decisionNumber],
    [labels.issuedOn, variety.issuedOn],
    [labels.growthDuration, variety.growthDuration],
    [labels.averageYield, variety.averageYield],
    [labels.region, variety.region]
  ];

  return (
    <Sheet open onOpenChange={(open) => !open && !busy && onClose()}>
      <SheetContent className='flex w-full flex-col sm:max-w-xl'>
        <SheetHeader>
          <SheetTitle>{variety.name}</SheetTitle>
          <SheetDescription>{variety.ownerName}</SheetDescription>
        </SheetHeader>
        <div className='flex flex-1 flex-col gap-6 overflow-y-auto px-4'>
          <VarietyStatusBadge status={variety.status} />
          <dl className='grid gap-x-4 gap-y-3 text-sm sm:grid-cols-[180px_minmax(0,1fr)]'>
            {details.map(([label, value]) => (
              <div key={label} className='contents'>
                <dt className='text-muted-foreground'>{label}</dt>
                <dd className='break-words'>{value || t.common.none}</dd>
              </div>
            ))}
          </dl>
          {variety.documentName && (
            <a
              href={`/api/backend/varieties/manage/${variety.id}/document`}
              className='hover:bg-muted flex items-center gap-2 rounded-md border px-3 py-2 text-sm'
            >
              <Icons.post aria-hidden className='size-4 shrink-0' />
              <span className='min-w-0 truncate'>{variety.documentName}</span>
            </a>
          )}
          {canManage && (
            <div className='flex flex-col gap-2'>
              <label htmlFor='reject-reason' className='text-sm font-medium'>
                {t.varieties.rejectReason}
              </label>
              <Textarea
                id='reject-reason'
                value={reason}
                maxLength={1000}
                placeholder={t.varieties.rejectPlaceholder}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          )}
        </div>
        {canManage && (
          <SheetFooter className='flex-row flex-wrap border-t'>
            {variety.status !== 'approved' && (
              <Button disabled={busy} onClick={() => decide('approved')}>
                <Icons.check aria-hidden className='size-4' />
                {t.varieties.approve}
              </Button>
            )}
            {variety.status !== 'rejected' && (
              <Button
                variant='outline'
                disabled={busy || !reason.trim()}
                onClick={() => decide('rejected')}
              >
                {variety.status === 'approved' ? t.varieties.unpublish : t.varieties.reject}
              </Button>
            )}
            <Button
              variant='destructive'
              className='ml-auto'
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              <Icons.trash aria-hidden className='size-4' />
              {t.common.delete}
            </Button>
          </SheetFooter>
        )}
        <AlertModal
          isOpen={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => remove.mutate(variety.id)}
          loading={remove.isPending}
          title={interpolate(t.common.confirmDelete, { name: variety.name })}
        />
      </SheetContent>
    </Sheet>
  );
}
