'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { TablePagination } from '@/components/data-table/table-pagination';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { myContentMutations, myContentQueries } from '../api';

const PAGE_SIZES = [10, 20, 50];

/** A branch and who is in it. A member of it also finds the way out here. */
export function BranchDetails({
  id,
  own,
  onLeft
}: {
  id: string;
  own: boolean;
  onLeft: () => void;
}) {
  const { locale, t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [confirming, setConfirming] = useState(false);
  const detail = useQuery(myContentQueries.branchDetail(id, page, pageSize));
  const leave = useMutation({
    ...myContentMutations.leaveBranch(),
    onSuccess: () => {
      toast.success(t.approvals.left);
      setConfirming(false);
      onLeft();
    },
    onError: (failure) => toast.error(failure.message),
    onSettled: () => queryClient.invalidateQueries()
  });

  if (detail.error) return <p role='alert'>{detail.error.message}</p>;
  if (!detail.data) return <Skeleton className='h-64 w-full' />;
  const { branch, members } = detail.data;
  const { name, scope, description, phone, email, leader, deputies, memberCount } = branch;
  const details = [
    [t.branches.scope, scope],
    [t.branches.leader, leader?.name],
    [t.branches.deputies, deputies?.map((deputy) => deputy.name).join(', ')],
    [t.approvals.branchPhone, phone],
    [t.approvals.branchEmail, email]
  ].filter(([, value]) => value);

  return (
    <div className='flex flex-col gap-4'>
      <section className='space-y-3 rounded-lg border p-4'>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div className='min-w-0'>
            <h2 className='text-lg font-semibold'>{name}</h2>
            <p className='text-muted-foreground text-sm'>
              {interpolate(t.branches.memberCount, { count: memberCount })}
            </p>
          </div>
          {own && (
            <Button size='sm' variant='outline' onClick={() => setConfirming(true)}>
              {t.approvals.leave}
            </Button>
          )}
        </div>
        {description && <p className='text-sm whitespace-pre-line'>{description}</p>}
        <dl className='grid gap-3 text-sm sm:grid-cols-2'>
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className='text-muted-foreground'>{label}</dt>
              <dd className='wrap-anywhere'>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className='flex flex-col gap-3'>
        <h2 className='font-semibold'>{t.branches.members}</h2>
        {members.length === 0 && (
          <p className='text-muted-foreground text-sm'>{t.branches.noMembers}</p>
        )}
        {members.map((member) => (
          <article key={member.id} className='rounded-lg border p-4'>
            <p className='font-medium'>{member.name}</p>
            <p className='text-muted-foreground text-sm'>
              {[member.province, member.activity?.[locale], member.joinedYear]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </article>
        ))}
        <TablePagination
          totalItems={memberCount}
          page={page}
          totalPages={Math.ceil(memberCount / pageSize)}
          pageSize={pageSize}
          pageSizeOptions={PAGE_SIZES}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      </section>
      <AlertModal
        isOpen={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => leave.mutate(id)}
        loading={leave.isPending}
        title={interpolate(t.approvals.leaveTitle, { branch: name })}
        description={t.approvals.leaveDescription}
        confirmLabel={t.approvals.leave}
      />
    </div>
  );
}
