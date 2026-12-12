'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { toast } from 'sonner';
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { TableSearch } from '@/components/data-table/table-search';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { useClampPage, useListParams } from '@/hooks/use-list-params';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { ALL, FilterSelect } from '@/components/filter-select';
import { memberQueries } from '@/features/members/api/queries';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { formatCount, interpolate } from '@/i18n/format';
import { branchMutations, branchQueries } from '../api/queries';
import { BRANCH_STATUSES, type Branch } from '../api/types';
import { BranchFormDialog } from './branch-form-dialog';
import { BranchMembersDialog } from './branch-members-dialog';

/** Lower case without Vietnamese accents, so `song hong` finds `Sông Hồng`. */
export const toSearchText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();

export function BranchesTable() {
  const { t } = useDashboardI18n();
  const list = useListParams();
  const [status, setStatus] = useQueryState('status', parseAsStringLiteral(BRANCH_STATUSES));
  const branches = useQuery(branchQueries.page({ ...list.query, status }));
  const items = branches.data?.data ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useClampPage(
    list.query.page,
    branches.data?.meta.totalPages,
    branches.isPlaceholderData,
    list.setPage
  );
  const statusItems = [
    { value: ALL, label: t.branches.allStatuses },
    ...BRANCH_STATUSES.map((value) => ({
      value,
      label: t.branches.statuses[value]
    }))
  ];

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <ListTable
        isLoading={branches.isPending}
        error={branches.error}
        isEmpty={items.length === 0}
        emptyText={list.query.search || status ? t.table.noResults : t.branches.empty}
        toolbar={
          <>
            <TableSearch
              placeholder={t.branches.search}
              value={list.searchText}
              onChange={list.setSearch}
            />
            <FilterSelect
              label={t.branches.status}
              items={statusItems}
              value={status ?? ALL}
              // Anything that is not a status clears the filter.
              onChange={(next) => {
                void setStatus(BRANCH_STATUSES.find((value) => value === next) ?? null);
                list.resetPage();
              }}
            />
          </>
        }
        columns={[
          {
            header: t.branches.name,
            className: 'sticky left-0 z-10 bg-muted min-w-44'
          },
          { header: t.branches.scope, className: 'min-w-56' },
          { header: t.members.phone },
          { header: t.members.email },
          { header: t.branches.leader },
          { header: t.branches.leaderPhone },
          { header: t.branches.leaderEmail },
          { header: t.branches.deputies },
          { header: t.branches.members },
          { header: t.common.status },
          {
            header: t.common.actions,
            className: 'sticky right-0 z-10 bg-muted text-right'
          }
        ]}
        pagination={<TablePagination {...list.pagination(branches.data?.meta)} />}
      >
        {items.map((branch) => (
          <BranchRow key={branch.id} branch={branch} onOpen={() => setSelectedId(branch.id)} />
        ))}
      </ListTable>
      {/* Looked up in the page, so the dialog shows the latest name and count. */}
      <BranchMembersDialog
        branch={items.find((branch) => branch.id === selectedId)}
        onClose={() => setSelectedId(null)}
      />
    </div>
  );
}

function BranchRow({ branch, onOpen }: { branch: Branch; onOpen: () => void }) {
  const { locale, t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.memberManage);
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const dash = '—';
  const { name } = branch;
  const { leader, deputies } = branch;
  const hasMembers = branch.memberCount > 0;

  const remove = useMutation({
    ...branchMutations.delete(),
    onSuccess: () => toast.success(t.branches.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: branchQueries.all() }),
        queryClient.invalidateQueries({ queryKey: memberQueries.all() })
      ]);
    }
  });

  return (
    <TableRow>
      <TableCell className='bg-background sticky left-0 z-10 font-medium'>{name}</TableCell>
      <TableCell className='max-w-72 truncate' title={branch.scope}>
        {branch.scope || dash}
      </TableCell>
      <TableCell className='tabular-nums'>{branch.phone || dash}</TableCell>
      <TableCell>{branch.email || dash}</TableCell>
      <TableCell>{leader?.name || dash}</TableCell>
      <TableCell className='tabular-nums'>{leader?.phone || dash}</TableCell>
      <TableCell>{leader?.email || dash}</TableCell>
      <TableCell>
        {deputies.length > 0 ? deputies.map((deputy) => deputy.name).join(', ') : dash}
      </TableCell>
      <TableCell className='align-top tabular-nums'>
        {formatCount(branch.memberCount, locale)}
      </TableCell>
      <TableCell className='align-top'>
        <Badge variant={branch.status === 'active' ? 'default' : 'secondary'}>
          {t.branches.statuses[branch.status]}
        </Badge>
      </TableCell>
      <TableCell className='bg-background sticky right-0 z-10 text-right whitespace-nowrap'>
        <Button
          variant='outline'
          size='sm'
          onClick={onOpen}
          aria-label={canManage ? t.branches.manageMembers : t.members.view}
          title={canManage ? t.branches.manageMembers : t.members.view}
        >
          <Icons.teams aria-hidden className='size-4' />
          <span className='hidden 2xl:inline'>
            {canManage ? t.branches.manageMembers : t.members.view}
          </span>
        </Button>
        {canManage && (
          <>
            <Button
              variant='ghost'
              size='icon'
              aria-label={interpolate(t.common.editItem, { name })}
              onClick={() => setEditOpen(true)}
            >
              <Icons.edit aria-hidden className='h-4 w-4' />
            </Button>
            {/* A disabled button shows no tooltip of its own: the wrapper explains it. */}
            <span title={hasMembers ? t.branches.deleteBlocked : undefined}>
              <Button
                variant='ghost'
                size='icon'
                aria-label={interpolate(t.common.deleteItem, { name })}
                disabled={hasMembers}
                onClick={() => setDeleteOpen(true)}
              >
                <Icons.trash aria-hidden className='h-4 w-4' />
              </Button>
            </span>
          </>
        )}
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && <BranchFormDialog branch={branch} open onOpenChange={setEditOpen} />}
        <AlertModal
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => remove.mutate(branch.id)}
          loading={remove.isPending}
          title={interpolate(t.common.confirmDelete, { name })}
          description={t.common.irreversible}
          confirmLabel={t.common.delete}
        />
      </TableCell>
    </TableRow>
  );
}
