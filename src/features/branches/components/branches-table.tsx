'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parseAsString, parseAsStringLiteral, useQueryState } from 'nuqs';
import { toast } from 'sonner';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { ALL, FilterSelect } from '@/features/events/components/filter-select';
import { memberQueries } from '@/features/members/api/queries';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { formatCount, interpolate } from '@/i18n/format';
import { branchMutations, branchQueries } from '../api/queries';
import { BRANCH_STATUSES, type Branch } from '../api/types';
import { BranchFormDialog } from './branch-form-dialog';
import { BranchMembersSheet } from './branch-members-sheet';

const COLUMN_COUNT = 8;

/** Lower case without Vietnamese accents, so `song hong` finds `Sông Hồng`. */
export const toSearchText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();

export function BranchesTable() {
  const { t } = useDashboardI18n();
  const branches = useQuery(branchQueries.list());
  const [search, setSearch] = useQueryState('search', parseAsString.withDefault(''));
  const [status, setStatus] = useQueryState('status', parseAsStringLiteral(BRANCH_STATUSES));
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (branches.error) return <p role='alert'>{branches.error.message}</p>;
  if (!branches.data) {
    return <DataTableSkeleton columnCount={COLUMN_COUNT} rowCount={5} filterCount={0} />;
  }

  // The list is complete, so it is searched here.
  const wanted = toSearchText(search.trim());
  const shown = branches.data.filter(
    (branch) =>
      (!status || branch.status === status) &&
      [
        branch.name,
        branch.scope,
        branch.leader?.name,
        ...branch.deputies.map((deputy) => deputy.name)
      ].some((value) => value && toSearchText(value).includes(wanted))
  );
  const statusItems = [
    { value: ALL, label: t.branches.allStatuses },
    ...BRANCH_STATUSES.map((value) => ({ value, label: t.branches.statuses[value] }))
  ];

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap gap-2'>
        <Input
          type='search'
          aria-label={t.branches.search}
          placeholder={t.branches.search}
          className='w-full sm:max-w-xs'
          value={search}
          onChange={(e) => void setSearch(e.target.value || null)}
        />
        <FilterSelect
          label={t.branches.status}
          items={statusItems}
          value={status ?? ALL}
          // Anything that is not a status clears the filter.
          onChange={(next) =>
            void setStatus(BRANCH_STATUSES.find((value) => value === next) ?? null)
          }
        />
      </div>
      <div className='overflow-x-auto rounded-lg border'>
        <Table>
          <TableHeader className='bg-muted'>
            <TableRow>
              <TableHead>{t.branches.name}</TableHead>
              <TableHead>{t.branches.scope}</TableHead>
              <TableHead>{t.branches.contact}</TableHead>
              <TableHead>{t.branches.leader}</TableHead>
              <TableHead>{t.branches.deputies}</TableHead>
              <TableHead>{t.branches.members}</TableHead>
              <TableHead>{t.common.status}</TableHead>
              <TableHead className='text-right'>{t.common.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={COLUMN_COUNT}
                  className='text-muted-foreground h-24 text-center'
                >
                  {wanted || status ? t.table.noResults : t.branches.empty}
                </TableCell>
              </TableRow>
            )}
            {shown.map((branch) => (
              <BranchRow key={branch.id} branch={branch} onOpen={() => setSelectedId(branch.id)} />
            ))}
          </TableBody>
        </Table>
      </div>
      {/* Looked up in the list, so the sheet shows the latest name and count. */}
      <BranchMembersSheet
        branch={branches.data.find((branch) => branch.id === selectedId)}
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
  const { name } = branch;
  const { leader, deputies } = branch;
  const leaderContact = [leader?.phone, leader?.email].filter(Boolean).join(' · ');
  const contact = [branch.phone, branch.email].filter(Boolean).join(' · ');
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
      <TableCell className='font-medium'>{name}</TableCell>
      <TableCell className='max-w-64 whitespace-normal'>
        {branch.scope ? <span title={branch.scope}>{branch.scope}</span> : '—'}
      </TableCell>
      <TableCell className='max-w-56 whitespace-normal'>{contact || '—'}</TableCell>
      <TableCell className='max-w-56 whitespace-normal'>
        {leader ? (
          <div className='flex flex-col'>
            <span>{leader.name}</span>
            {leaderContact && (
              <span className='text-muted-foreground text-xs'>{leaderContact}</span>
            )}
          </div>
        ) : (
          '—'
        )}
      </TableCell>
      <TableCell className='max-w-56 whitespace-normal'>
        {deputies.length > 0 ? deputies.map((deputy) => deputy.name).join(', ') : '—'}
      </TableCell>
      <TableCell className='tabular-nums'>{formatCount(branch.memberCount, locale)}</TableCell>
      <TableCell>
        <Badge variant={branch.status === 'active' ? 'default' : 'secondary'}>
          {t.branches.statuses[branch.status]}
        </Badge>
      </TableCell>
      <TableCell className='text-right whitespace-nowrap'>
        <Button variant='outline' size='sm' onClick={onOpen}>
          <Icons.teams aria-hidden className='size-4' />
          {canManage ? t.branches.manageMembers : t.members.view}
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
