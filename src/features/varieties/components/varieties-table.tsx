'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Button } from '@/components/ui/button';
import { useDataTable } from '@/hooks/use-data-table';
import { productCategoryQueries } from '@/features/product-categories/api/queries';
import { Icons } from '@/components/icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { useDebounce } from '@/hooks/use-debounce';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { varietyQueries } from '../api/queries';
import { CIRCULATION_FORMS, REVIEW_STATUSES, VALIDITIES, type ReviewedVariety } from '../api/types';
import { VarietyReviewDialog } from './variety-review-dialog';
import { VarietyFormDialog } from './variety-form-dialog';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useVarietyVisibility, VisibilityMenuItem } from './variety-visibility';
import { VarietyFilters } from './variety-filters';
import { useVarietyColumns } from './variety-columns';
import { VarietyFileViewer } from './variety-file-viewer';

/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;

export function VarietiesTable() {
  const { t } = useDashboardI18n();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    search: parseAsString.withDefault(''),
    status: parseAsStringLiteral(REVIEW_STATUSES),
    categoryId: parseAsString,
    form: parseAsStringLiteral(CIRCULATION_FORMS),
    validity: parseAsStringLiteral(VALIDITIES)
  });

  const base = useVarietyColumns({ withOwner: true });
  const { ask, dialog } = useVarietyVisibility(false);
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.productManage);
  const [viewing, setViewing] = useState<ReviewedVariety | null>(null);
  const [editing, setEditing] = useState<ReviewedVariety | null>(null);
  const columns = useMemo<ColumnDef<DataTableFeatures, ReviewedVariety>[]>(
    () => [
      ...base,
      {
        id: 'actions',
        size: 64,
        enableResizing: false,
        cell: ({ row: { original: variety } }) => (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              render={
                <Button
                  variant='ghost'
                  size='icon'
                  aria-label={`${t.common.openMenu}: ${variety.name}`}
                />
              }
            >
              <Icons.ellipsis aria-hidden className='h-4 w-4' />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-48'>
              <DropdownMenuGroup>
                {canManage && variety.status === 'approved' && (
                  <VisibilityMenuItem variety={variety} onClick={() => ask(variety)} />
                )}
                <DropdownMenuItem onClick={() => setSelectedId(variety.id)}>
                  <Icons.eye aria-hidden className='mr-2 h-4 w-4' /> {t.varieties.viewDetails}
                </DropdownMenuItem>
                {canManage && (
                  <DropdownMenuItem onClick={() => setEditing(variety)}>
                    <Icons.edit aria-hidden className='mr-2 h-4 w-4' /> {t.common.update}
                  </DropdownMenuItem>
                )}
                {variety.documentName && (
                  <DropdownMenuItem onClick={() => setViewing(variety)}>
                    <Icons.post aria-hidden className='mr-2 h-4 w-4' /> {t.varieties.viewDocument}
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      }
    ],
    [base, t, ask, canManage]
  );
  const categories = useQuery(productCategoryQueries.list());
  const search = useDebounce(params.search, 300);

  const { data, error } = useQuery(
    varietyQueries.managed({
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      status: params.status ?? undefined,
      categoryId: params.categoryId ?? undefined,
      form: params.form ?? undefined,
      validity: params.validity ?? undefined,
      search: search.trim().slice(0, 100) || undefined
    })
  );
  const { table } = useDataTable({
    data: data?.data ?? [],
    columns,
    pageCount: data?.meta.totalPages ?? -1,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  if (error) return <p role='alert'>{error.message}</p>;
  // Taken from the list, so that what is shown and what is approved are the same revision.
  const selected = data?.data.find((variety) => variety.id === selectedId);

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <VarietyFilters
        values={params}
        statuses={REVIEW_STATUSES}
        categories={categories.data}
        // Another filter has other pages: start from the first one.
        onChange={(next) =>
          void setParams({ ...next, search: next.search ?? params.search, page: 1 })
        }
      />
      {data ? (
        <DataTable table={table} totalItems={data?.meta.total} />
      ) : (
        <DataTableSkeleton columnCount={11} rowCount={10} filterCount={0} />
      )}
      {viewing?.documentName && (
        <VarietyFileViewer
          url={`/api/backend/products/manage/${viewing.id}/document`}
          name={viewing.documentName}
          onClose={() => setViewing(null)}
        />
      )}
      {dialog}
      {editing && <VarietyFormDialog variety={editing} manage onClose={() => setEditing(null)} />}
      {selected && (
        <VarietyReviewDialog
          key={`${selected.id}-${selected.revision}`}
          variety={selected}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
