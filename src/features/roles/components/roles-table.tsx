'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { TableSearch } from '@/components/data-table/table-search';
import { useClampPage, useListParams } from '@/hooks/use-list-params';
import { TableCell, TableRow } from '@/components/ui/table';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { roleMutations, roleQueries } from '../api/queries';
import type { Role } from '../api/types';
import { canGrant } from '../can-grant';
import { RoleFormSheet } from './role-form-sheet';

export function RolesTable() {
  const { t } = useDashboardI18n();
  const list = useListParams();
  const roles = useQuery(roleQueries.page(list.query));
  const items = roles.data?.data ?? [];
  useClampPage(list.query.page, roles.data?.meta.totalPages, roles.isPlaceholderData, list.setPage);

  return (
    <ListTable
      isLoading={roles.isPending}
      error={roles.error}
      isEmpty={items.length === 0}
      emptyText={list.query.search ? t.table.noResults : undefined}
      toolbar={
        <TableSearch
          placeholder={t.table.search}
          value={list.searchText}
          onChange={list.setSearch}
        />
      }
      columns={[
        { header: t.common.name },
        { header: t.roles.permissions },
        { header: t.common.actions, className: 'w-24 text-right' }
      ]}
      pagination={<TablePagination {...list.pagination(roles.data?.meta)} />}
    >
      {items.map((role) => (
        <RoleRow key={role.id} role={role} />
      ))}
    </ListTable>
  );
}

function RoleRow({ role }: { role: Role }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { user, can } = useAuth();
  const { t } = useDashboardI18n();
  const editable = !role.isSystem && can(PERMISSIONS.roleManage) && canGrant(user, role);

  const deleteMutation = useMutation({
    ...roleMutations.delete(),
    onSuccess: () => toast.success(t.roles.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({ queryKey: roleQueries.all() });
    }
  });

  return (
    <TableRow>
      <TableCell>
        <div className='flex flex-col'>
          <span className='font-medium'>
            {role.name} {role.isSystem && <Badge variant='secondary'>{t.roles.system}</Badge>}
          </span>
          <span className='text-muted-foreground text-xs'>{role.slug}</span>
        </div>
      </TableCell>
      <TableCell>
        <div className='flex flex-wrap gap-1'>
          {role.permissions.length === 0 && (
            <span className='text-muted-foreground text-xs'>{t.common.none}</span>
          )}
          {role.permissions.map((permission) => (
            <Badge key={permission} variant='outline'>
              {permission}
            </Badge>
          ))}
        </div>
      </TableCell>
      <TableCell className='text-right'>
        {editable && (
          <>
            <Button
              variant='ghost'
              size='icon'
              aria-label={interpolate(t.common.editItem, { name: role.name })}
              onClick={() => setEditOpen(true)}
            >
              <Icons.edit className='h-4 w-4' />
            </Button>
            <Button
              variant='ghost'
              size='icon'
              aria-label={interpolate(t.common.deleteItem, { name: role.name })}
              onClick={() => setDeleteOpen(true)}
            >
              <Icons.trash className='h-4 w-4' />
            </Button>
            <RoleFormSheet role={role} open={editOpen} onOpenChange={setEditOpen} />
            <AlertModal
              isOpen={deleteOpen}
              onClose={() => setDeleteOpen(false)}
              onConfirm={() => deleteMutation.mutate(role.id)}
              loading={deleteMutation.isPending}
            />
          </>
        )}
      </TableCell>
    </TableRow>
  );
}
