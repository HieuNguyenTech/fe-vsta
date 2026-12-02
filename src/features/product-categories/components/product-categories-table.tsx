'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDataTable } from '@/hooks/use-data-table';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { productCategoryMutations, productCategoryQueries } from '../api/queries';
import type { ProductCategory } from '../api/types';
import { ProductCategoryFormDialog } from './product-category-form-dialog';

/** The product categories shared by all members, for the office. */
export function ProductCategoriesTable() {
  const { t } = useDashboardI18n();
  const labels = t.productCategories;
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.productManage);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<ProductCategory | null>(null);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<ProductCategory | null>(null);
  const { data, error } = useQuery(productCategoryQueries.list());
  const remove = useMutation({
    ...productCategoryMutations.delete(),
    onSuccess: () => toast.success(labels.deleted),
    // A category that still has products is refused by the backend, with its reason.
    onError: (failure) => toast.error(failure.message),
    onSettled: () => {
      setRemoving(null);
      return queryClient.invalidateQueries({
        queryKey: productCategoryQueries.all()
      });
    }
  });

  const columns = useMemo<ColumnDef<DataTableFeatures, ProductCategory>[]>(
    () => [
      {
        accessorKey: 'name',
        header: labels.name,
        enableSorting: false,
        cell: ({ row }) => <span className='font-medium'>{row.original.name}</span>
      },
      {
        accessorKey: 'description',
        header: labels.descriptionField,
        enableSorting: false,
        size: 320,
        cell: ({ row }) => (
          <span className='text-muted-foreground line-clamp-2 whitespace-normal'>
            {row.original.description ?? t.common.none}
          </span>
        )
      },
      {
        accessorKey: 'productCount',
        header: labels.productCount,
        enableSorting: false,
        size: 120
      },
      {
        id: 'actions',
        size: 64,
        enableResizing: false,
        cell: ({ row }) =>
          canManage ? (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger render={<Button variant='ghost' className='h-8 w-8 p-0' />}>
                <span className='sr-only'>{t.common.openMenu}</span>
                <Icons.ellipsis className='h-4 w-4' />
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{t.common.actions}</DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => setEditing(row.original)}>
                    <Icons.edit className='mr-2 h-4 w-4' /> {t.common.update}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={(row.original.productCount ?? 0) > 0}
                    onClick={() => setRemoving(row.original)}
                  >
                    <Icons.trash className='mr-2 h-4 w-4' /> {t.common.delete}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null
      }
    ],
    [t, labels, canManage]
  );

  const { table } = useDataTable({
    data: data ?? [],
    columns,
    pageCount: 1,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  if (error) return <p role='alert'>{error.message}</p>;

  return (
    <div className='flex flex-1 flex-col gap-4'>
      {canManage && (
        <div className='flex justify-end'>
          <Button onClick={() => setAdding(true)}>
            <Icons.add aria-hidden className='size-4' />
            {labels.add}
          </Button>
        </div>
      )}
      {data ? (
        data.length === 0 ? (
          <p className='text-muted-foreground text-sm'>{labels.empty}</p>
        ) : (
          <DataTable table={table} />
        )
      ) : (
        <DataTableSkeleton columnCount={4} rowCount={8} filterCount={0} />
      )}

      {adding && <ProductCategoryFormDialog onClose={() => setAdding(false)} />}
      {editing && <ProductCategoryFormDialog category={editing} onClose={() => setEditing(null)} />}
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
