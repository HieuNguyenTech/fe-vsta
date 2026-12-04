'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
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
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { approvalMutations } from '../api/queries';
import type { ApprovalType } from '../api/types';

/** What a member is about to do, and to what. */
export type RequestAction = { title: string } & (
  | { kind: 'send'; type: ApprovalType; targetId: string; label?: string }
  | { kind: 'withdraw'; id: string }
);

/** Sends or takes back a request, with a message to the office. Mounted for one action. */
export function RequestSheet({ action, onClose }: { action: RequestAction; onClose: () => void }) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const sending = action.kind === 'send';
  const submit = useMutation(approvalMutations.submit());
  const withdraw = useMutation(approvalMutations.withdraw());
  const pending = submit.isPending || withdraw.isPending;
  const label = action.kind === 'send' ? (action.label ?? t.approvals.send) : t.approvals.withdraw;
  const placeholder = sending ? t.approvals.note : t.approvals.withdrawNote;
  const callbacks = {
    onSuccess: () => {
      toast.success(sending ? t.approvals.sent : t.approvals.withdrawn);
      onClose();
    },
    onError: (failure: Error) => toast.error(failure.message),
    onSettled: () => queryClient.invalidateQueries()
  };

  return (
    // Stays open while the request is on its way.
    <Sheet open onOpenChange={(open) => !open && !pending && onClose()}>
      <SheetContent className='w-full data-[side=right]:sm:max-w-md'>
        <SheetHeader>
          <SheetTitle>{label}</SheetTitle>
          <SheetDescription>{action.title}</SheetDescription>
        </SheetHeader>
        <form
          className='flex min-h-0 flex-1 flex-col'
          onSubmit={(event) => {
            event.preventDefault();
            const message = note.trim() || undefined;
            if (action.kind === 'send') {
              const { type, targetId } = action;
              submit.mutate({ type, targetId, note: message }, callbacks);
            } else {
              withdraw.mutate({ id: action.id, note: message }, callbacks);
            }
          }}
        >
          <div className='flex-1 overflow-y-auto px-4'>
            <Textarea
              aria-label={placeholder}
              placeholder={placeholder}
              maxLength={1000}
              rows={6}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          <SheetFooter>
            <Button type='submit' disabled={pending}>
              {label}
            </Button>
            <Button type='button' variant='outline' disabled={pending} onClick={onClose}>
              {t.common.cancel}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
