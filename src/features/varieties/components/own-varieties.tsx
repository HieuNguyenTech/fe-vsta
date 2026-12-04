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
import { useDataTable } from '@/hooks/use-data-table';
import { LOCALE_TAGS } from '@/i18n/config';
import { RequestSheet, type RequestAction } from '@/features/approvals/components/request-sheet';
import { myContentQueries } from '@/features/my-content/api';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { varietyMutations, varietyQueries } from '../api/queries';
import type { ReviewedVariety } from '../api/types';
import { VarietyFileViewer } from './variety-file-viewer';
import { VarietyFormDialog } from './variety-form-dialog';
import { VarietyStatusBadge } from './variety-status-badge';

/** The varieties of the signed-in member. */
export function OwnVarieties() {
  const { locale, t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<RequestAction | null>(null);
  const requests = useQuery(myContentQueries.requests());
  const [editing, setEditing] = useState<ReviewedVariety | null>(null);
  const [viewing, setViewing] = useState<ReviewedVariety | null>(null);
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

  const columns = useMemo<ColumnDef<DataTableFeatures, ReviewedVariety>[]>(
    () => [
      {
        accessorKey: 'name',
        header: t.varieties.fields.name,
        enableSorting: false,
        cell: ({ row }) => (
          <div className='flex flex-col'>
            <span className='font-medium'>{row.original.name}</span>
            <span className='text-muted-foreground text-xs'>{row.original.code}</span>
            {row.original.status === 'rejected' && row.original.rejectReason && (
              <span className='text-destructive text-xs'>
                {t.varieties.rejectReason}: {row.original.rejectReason}
              </span>
            )}
          </div>
        )
      },
      {
        accessorKey: 'categoryName',
        header: t.varieties.fields.category,
        enableSorting: false
      },
      {
        accessorKey: 'species',
        header: t.varieties.fields.species,
        enableSorting: false
      },
      {
        accessorKey: 'form',
        header: t.varieties.fields.form,
        enableSorting: false,
        cell: ({ row }) => t.varieties.forms[row.original.form]
      },
      {
        accessorKey: 'validity',
        header: t.varieties.fields.validity,
        enableSorting: false,
        cell: ({ row }) => t.varieties.validities[row.original.validity]
      },
      {
        accessorKey: 'decisionNumber',
        header: t.varieties.fields.decisionNumber,
        enableSorting: false,
        cell: ({ row }) => row.original.decisionNumber ?? t.common.none
      },
      {
        accessorKey: 'issuedOn',
        header: t.varieties.fields.issuedOn,
        enableSorting: false,
        cell: ({ row }) => row.original.issuedOn ?? t.common.none
      },
      {
        accessorKey: 'status',
        header: t.common.status,
        enableSorting: false,
        cell: ({ row }) => <VarietyStatusBadge status={row.original.status} />
      },
      {
        accessorKey: 'updatedAt',
        header: t.varieties.updatedAt,
        enableSorting: false,
        cell: ({ row }) => new Date(row.original.updatedAt).toLocaleDateString(LOCALE_TAGS[locale])
      },
      {
        id: 'actions',
        // Only the menu button: the default width of a column is far wider.
        size: 64,
        enableResizing: false,
        cell: ({ row }) => (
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
                {row.original.documentName && (
                  <DropdownMenuItem onClick={() => setViewing(row.original)}>
                    <Icons.post className='mr-2 h-4 w-4' /> {t.varieties.viewDocument}
                  </DropdownMenuItem>
                )}
                {(row.original.status === 'draft' || row.original.status === 'rejected') && (
                  <DropdownMenuItem
                    onClick={() =>
                      setAction({
                        kind: 'send',
                        type: 'product',
                        targetId: row.original.id,
                        title: row.original.name,
                        label: t.varieties.submit
                      })
                    }
                  >
                    <Icons.check className='mr-2 h-4 w-4' /> {t.varieties.submit}
                  </DropdownMenuItem>
                )}
                {(row.original.status === 'draft' || row.original.status === 'rejected') && (
                  <>
                    <DropdownMenuItem onClick={() => setEditing(row.original)}>
                      <Icons.edit className='mr-2 h-4 w-4' /> {t.common.update}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setRemoving(row.original)}>
                      <Icons.trash className='mr-2 h-4 w-4' /> {t.common.delete}
                    </DropdownMenuItem>
                  </>
                )}
                {row.original.status === 'pending' && (
                  <DropdownMenuItem
                    // The request is needed to take it back.
                    disabled={!requests.data}
                    onClick={() => {
                      const request = requests.data?.find(
                        (item) => item.targetId === row.original.id && item.status === 'pending'
                      );
                      if (request) {
                        setAction({ kind: 'withdraw', id: request.id, title: row.original.name });
                      }
                    }}
                  >
                    <Icons.checks className='mr-2 h-4 w-4' /> {t.approvals.withdraw}
                  </DropdownMenuItem>
                )}
                {row.original.status === 'approved' && !row.original.documentName && (
                  <DropdownMenuItem disabled>{t.approvals.locked}</DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      }
    ],
    [locale, t, requests.data]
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
      {data ? (
        data.length === 0 ? (
          <p className='text-muted-foreground text-sm'>{t.varieties.empty}</p>
        ) : (
          <DataTable table={table} />
        )
      ) : (
        <DataTableSkeleton columnCount={11} rowCount={10} filterCount={0} />
      )}

      {viewing?.documentName && (
        <VarietyFileViewer
          url={`/api/backend/member-portal/products/${viewing.id}/document`}
          name={viewing.documentName}
          onClose={() => setViewing(null)}
        />
      )}
      {action && <RequestSheet action={action} onClose={() => setAction(null)} />}
      {editing && <VarietyFormDialog variety={editing} onClose={() => setEditing(null)} />}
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
