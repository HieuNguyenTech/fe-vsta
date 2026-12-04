'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { approvalMutations } from '../api/queries';
import type { Approval, RecordApproval } from '../api/types';
import { ApprovalStatusBadge } from './approval-status-badge';
import { RejectDialog } from './reject-dialog';

/** How the review of what a member wrote went. A record of the office needs none. */
export function RecordApprovalCell({ record }: { record: RecordApproval }) {
  const { t } = useDashboardI18n();
  const { approvalStatus, approvalRequest } = record;
  if (!approvalStatus) return <span className='text-muted-foreground'>{t.common.none}</span>;

  return (
    <div className='flex max-w-64 flex-col items-start gap-1 whitespace-normal'>
      <ApprovalStatusBadge status={approvalStatus} />
      {approvalStatus === 'rejected' && approvalRequest?.reason && (
        <span className='text-destructive text-xs'>{approvalRequest.reason}</span>
      )}
    </div>
  );
}

/** Deciding a waiting request from the list of its records. */
export function useRecordDecision(record: RecordApproval) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const [rejecting, setRejecting] = useState<Approval | null>(null);
  const approve = useMutation({
    ...approvalMutations.decide(),
    onSuccess: () => toast.success(t.approvals.approved),
    onError: (failure) => toast.error(failure.message),
    onSettled: () => queryClient.invalidateQueries()
  });
  const request =
    record.approvalStatus === 'pending' ? (record.approvalRequest ?? undefined) : undefined;

  return {
    /** Rows of the actions menu; nothing unless a request waits. */
    items: request && (
      <>
        <DropdownMenuItem
          disabled={approve.isPending}
          onClick={() => approve.mutate({ id: request.id, status: 'approved' })}
        >
          <Icons.check aria-hidden className='mr-2 h-4 w-4' />
          {t.approvals.approve}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setRejecting(request)}>
          <Icons.close aria-hidden className='mr-2 h-4 w-4' />
          {t.approvals.reject}
        </DropdownMenuItem>
      </>
    ),
    /** Rendered outside the menu, which closes when a row is picked. */
    dialog: rejecting && (
      <RejectDialog
        approval={rejecting}
        onClose={() => {
          setRejecting(null);
          void queryClient.invalidateQueries();
        }}
      />
    )
  };
}
