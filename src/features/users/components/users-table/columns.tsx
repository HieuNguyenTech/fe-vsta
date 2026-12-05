'use client';

import { useMemo } from 'react';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTableColumnHeader } from '@/components/data-table/data-table-column-header';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import type { DataTableFeatures } from '@/lib/data-table-features';
import type { User } from '../../api/types';
import { CellAction } from './cell-action';
import { RoleBadges } from './role-badges';

// Sorting is off: the backend list does not support it. The name filter searches names and emails.
export function useUserColumns() {
  const { t } = useDashboardI18n();

  return useMemo<ColumnDef<DataTableFeatures, User>[]>(
    () => [
      {
        id: 'name',
        accessorKey: 'name',
        enableSorting: false,
        header: ({ column }) => <DataTableColumnHeader column={column} label={t.common.name} />,
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <span className='font-medium'>{row.original.name}</span>
            <span className='text-muted-foreground text-xs'>{row.original.email}</span>
          </div>
        ),
        meta: {
          label: t.common.name,
          placeholder: t.users.searchPlaceholder,
          variant: 'text',
          icon: Icons.text
        },
        enableColumnFilter: true
      },
      {
        id: 'roles',
        accessorKey: 'roleIds',
        enableSorting: false,
        header: ({ column }) => <DataTableColumnHeader column={column} label={t.users.roles} />,
        cell: ({ row }) => <RoleBadges roleIds={row.original.roleIds} />,
        meta: { label: t.users.roles }
      },
      {
        id: 'status',
        accessorKey: 'disabled',
        enableSorting: false,
        header: ({ column }) => <DataTableColumnHeader column={column} label={t.common.status} />,
        cell: ({ row }) => (
          <Badge variant={row.original.disabled ? 'secondary' : 'default'}>
            {row.original.disabled ? t.users.disabled : t.users.active}
          </Badge>
        ),
        meta: { label: t.common.status }
      },
      {
        id: 'actions',
        cell: ({ row }) => <CellAction data={row.original} />
      }
    ],
    [t]
  );
}
