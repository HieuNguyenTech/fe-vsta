'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { VisibilityConfirm } from '@/features/approvals/components/visibility-confirm';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { varietyMutations, varietyQueries } from '../api/queries';
import type { ReviewedVariety } from '../api/types';

/** Whether visitors see it: approval alone does not show a variety. */
export function isShown(variety: ReviewedVariety) {
  return variety.status === 'approved' && variety.isPublished;
}

export function VisibilityMenuItem({
  variety,
  onClick
}: {
  variety: ReviewedVariety;
  onClick: () => void;
}) {
  const { t } = useDashboardI18n();
  const shown = isShown(variety);
  const Icon = shown ? Icons.eyeOff : Icons.eye;

  return (
    <DropdownMenuItem onClick={onClick}>
      <Icon aria-hidden className='mr-2 h-4 w-4' />
      {shown ? t.approvals.hide : t.approvals.show}
    </DropdownMenuItem>
  );
}

/** Asks before a variety is shown or hidden; `own` goes through the member area. */
export function useVarietyVisibility(own: boolean) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const [asked, setAsked] = useState<ReviewedVariety | null>(null);
  const mutation = useMutation({
    ...varietyMutations.setVisibility(),
    onSuccess: (_, { isPublished }) =>
      toast.success(isPublished ? t.approvals.shown : t.approvals.hidden),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setAsked(null);
      return queryClient.invalidateQueries({ queryKey: varietyQueries.all() });
    }
  });

  const dialog = (
    <VisibilityConfirm
      open={asked !== null}
      publishing={asked ? !isShown(asked) : true}
      name={asked?.name ?? ''}
      loading={mutation.isPending}
      onClose={() => setAsked(null)}
      onConfirm={() =>
        asked && mutation.mutate({ id: asked.id, isPublished: !isShown(asked), own })
      }
    />
  );

  return { ask: setAsked, dialog };
}
