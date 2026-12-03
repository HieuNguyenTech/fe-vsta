'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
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
import { Textarea } from '@/components/ui/textarea';
import { LoadingButton } from '@/components/ui/loading-button';
import { researchMutations, researchQueries } from '../api/queries';
import type { ResearchProject } from '../api/types';
import type { ResearchApprovalStatus } from '../kinds';

/** Where an admin approves or rejects a project. Needs `research:approve`; the server checks it too. */
export function ResearchReviewDialog({
  project,
  open,
  onOpenChange
}: {
  project: ResearchProject;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const [note, setNote] = useState(project.approvalNote);
  const [choice, setChoice] = useState<ResearchApprovalStatus | null>(null);

  const mutation = useMutation({
    ...researchMutations.review(),
    onSuccess: () => {
      toast.success(t.research.reviewed);
      onOpenChange(false);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: researchQueries.all() })
  });

  const submit = (approvalStatus: ResearchApprovalStatus) => {
    setChoice(approvalStatus);
    mutation.mutate({
      id: project.id,
      values: {
        approvalStatus,
        approvalNote: approvalStatus === 'rejected' ? note : ''
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{t.research.reviewTitle}</DialogTitle>
          <DialogDescription>{project.title.vi}</DialogDescription>
        </DialogHeader>
        <div className='space-y-2'>
          <p className='text-muted-foreground text-sm'>{t.research.reviewDescription}</p>
          <FieldLabel htmlFor={`review-note-${project.id}`}>{t.research.reviewNote}</FieldLabel>
          <Textarea
            id={`review-note-${project.id}`}
            value={note}
            maxLength={1000}
            rows={3}
            placeholder={t.research.reviewNotePlaceholder}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <DialogFooter>
          <LoadingButton
            loading={mutation.isPending && choice === 'approved'}
            disabled={mutation.isPending}
            type='button'
            onClick={() => submit('approved')}
          >
            {t.research.approve}
          </LoadingButton>
          <LoadingButton
            loading={mutation.isPending && choice === 'rejected'}
            disabled={mutation.isPending}
            type='button'
            variant='destructive'
            onClick={() => submit('rejected')}
          >
            {t.research.reject}
          </LoadingButton>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t.common.cancel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
