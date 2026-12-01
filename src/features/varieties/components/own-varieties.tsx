'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { varietyMutations, varietyQueries } from '../api/queries';
import type { ReviewedVariety } from '../api/types';
import { VarietyFormSheet } from './variety-form-sheet';
import { VarietyStatusBadge } from './variety-status-badge';

/** The varieties of the signed-in member. */
export function OwnVarieties() {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  // `null` is closed, `'new'` a variety that does not exist yet.
  const [editing, setEditing] = useState<ReviewedVariety | 'new' | null>(null);
  const [removing, setRemoving] = useState<ReviewedVariety | null>(null);
  const { data, error } = useQuery(varietyQueries.own());
  const remove = useMutation({
    ...varietyMutations.deleteOwn(),
    onSuccess: () => toast.success(t.varieties.deleted),
    onError: (failure) => toast.error(failure.message),
    onSettled: () => {
      setRemoving(null);
      return queryClient.invalidateQueries({ queryKey: varietyQueries.all() });
    }
  });

  if (error) return <p role='alert'>{error.message}</p>;
  if (!data) return <Spinner className='mx-auto' />;

  return (
    <div className='flex flex-col gap-4'>
      <Button className='w-fit' onClick={() => setEditing('new')}>
        <Icons.add aria-hidden className='size-4' />
        {t.varieties.add}
      </Button>

      {data.length === 0 && <p className='text-muted-foreground text-sm'>{t.varieties.empty}</p>}

      <ul className='flex flex-col gap-3'>
        {data.map((variety) => (
          <li key={variety.id}>
            <Card>
              <CardContent className='flex flex-col gap-3 sm:flex-row sm:items-center'>
                <div className='flex min-w-0 flex-1 flex-col gap-1'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <span className='font-medium break-words'>{variety.name}</span>
                    <VarietyStatusBadge status={variety.status} />
                  </div>
                  <span className='text-muted-foreground text-sm'>
                    {variety.code} · {t.varieties.cropGroups[variety.cropGroup]}
                  </span>
                  {variety.status === 'rejected' && variety.rejectReason && (
                    <p className='text-destructive text-sm'>
                      {t.varieties.rejectReason}: {variety.rejectReason}
                    </p>
                  )}
                </div>
                <div className='flex flex-wrap gap-2'>
                  {variety.documentName && (
                    <a
                      href={`/api/backend/member-portal/varieties/${variety.id}/document`}
                      className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                    >
                      {t.varieties.download}
                    </a>
                  )}
                  <Button variant='outline' size='sm' onClick={() => setEditing(variety)}>
                    <Icons.edit aria-hidden className='size-4' />
                    {t.common.update}
                  </Button>
                  <Button variant='outline' size='sm' onClick={() => setRemoving(variety)}>
                    <Icons.trash aria-hidden className='size-4' />
                    {t.common.delete}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      {editing && (
        <VarietyFormSheet
          variety={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      <AlertModal
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing.id)}
        loading={remove.isPending}
        title={removing ? interpolate(t.common.confirmDelete, { name: removing.name }) : undefined}
      />
    </div>
  );
}
