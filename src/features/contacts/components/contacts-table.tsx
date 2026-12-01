'use client';

import { useMemo } from 'react';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { LOCALE_TAGS } from '@/i18n/config';
import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, useQueryStates } from 'nuqs';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { useDataTable } from '@/hooks/use-data-table';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { contactQueries } from '../api/queries';
import type { Contact } from '../api/types';
import type { ColumnDef } from '@tanstack/react-table';

export function ContactsTable() {
  const { locale, t } = useDashboardI18n();
  const columns = useMemo<ColumnDef<DataTableFeatures, Contact>[]>(
    () => [
      { accessorKey: 'name', header: t.contacts.name },
      { accessorKey: 'email', header: t.contacts.email },
      { accessorKey: 'subject', header: t.contacts.subject },
      { accessorKey: 'company', header: t.contacts.company },
      {
        accessorKey: 'status',
        header: t.common.status,
        cell: ({ row }) => t.contacts.statuses[row.original.status]
      },
      {
        accessorKey: 'createdAt',
        header: t.contacts.createdAt,
        cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(LOCALE_TAGS[locale])
      }
    ],
    [locale, t]
  );
  const [params] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10)
  });
  const { data, error } = useQuery(
    contactQueries.list({ page: params.page, limit: params.perPage })
  );
  const { table } = useDataTable({
    data: data?.data ?? [],
    columns,
    pageCount: data?.meta.totalPages ?? -1,
    shallow: true
  });

  if (error) return <p role='alert'>{error.message}</p>;
  if (!data) return <DataTableSkeleton columnCount={6} rowCount={10} filterCount={0} />;
  return <DataTable table={table} />;
}
