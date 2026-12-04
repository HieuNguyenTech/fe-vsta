'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldLabel } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Textarea } from '@/components/ui/textarea';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { approvalMutations, approvalQueries } from '../api/queries';
import type { Approval } from '../api/types';

/** A rejection always carries a reason, which the member reads. */
export function RejectDialog({ approval, onClose }: { approval: Approval; onClose: () => void }) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const mutation = useMutation({
    ...approvalMutations.decide(),
    onSuccess: () => {
      toast.success(t.approvals.rejected);
      onClose();
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: approvalQueries.all() })
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-lg'>
        <form
          className='contents'
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate({ id: approval.id, status: 'rejected', reason: reason.trim() });
          }}
        >
          <DialogHeader>
            <DialogTitle>{t.approvals.rejectTitle}</DialogTitle>
            <DialogDescription>{approval.title}</DialogDescription>
          </DialogHeader>
          <div className='space-y-2'>
            <FieldLabel htmlFor='reject-reason'>{t.approvals.reason}</FieldLabel>
            <Textarea
              id='reject-reason'
              required
              rows={4}
              maxLength={1000}
              value={reason}
              placeholder={t.approvals.reasonPlaceholder}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              {t.common.cancel}
            </Button>
            <LoadingButton
              type='submit'
              variant='destructive'
              loading={mutation.isPending}
              disabled={!reason.trim()}
            >
              {t.approvals.reject}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
