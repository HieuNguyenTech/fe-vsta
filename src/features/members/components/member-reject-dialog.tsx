'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { LoadingButton } from '@/components/ui/loading-button';
import { Textarea } from '@/components/ui/textarea';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';

/** The same limit as the backend. */
const MAX_REASON = 2000;

/** Asks why, before refusing an application or withdrawing an approval. */
export function MemberRejectDialog({
  action,
  email,
  loading,
  onClose,
  onConfirm
}: {
  action: 'reject' | 'revoke';
  email: string;
  loading: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const { t } = useDashboardI18n();
  const [reason, setReason] = useState('');
  const text = t.members.confirm[action];

  return (
    <Dialog open onOpenChange={(open) => !open && !loading && onClose()} disablePointerDismissal>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{text.title}</DialogTitle>
          <DialogDescription>{interpolate(text.description, { email })}</DialogDescription>
        </DialogHeader>
        <label className='flex flex-col gap-2 text-sm font-medium'>
          {t.members.rejectionReason} *
          <Textarea
            className='min-h-32'
            required
            maxLength={MAX_REASON}
            placeholder={t.members.rejectionPlaceholder}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </label>
        <DialogFooter>
          <Button variant='outline' disabled={loading} onClick={onClose}>
            {t.common.cancel}
          </Button>
          <LoadingButton
            variant='destructive'
            loading={loading}
            disabled={!reason.trim()}
            onClick={() => onConfirm(reason.trim())}
          >
            {text.action}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
