'use client';

import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { DataTableToolbar } from '@/components/data-table/data-table-toolbar';
import { ALL, FilterSelect } from '@/components/filter-select';
import { roleQueries } from '@/features/roles/api/queries';
import { useDataTable } from '@/hooks/use-data-table';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { userQueries } from '../../api/queries';
import { useUserColumns } from './columns';

/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;
const ACCOUNT_STATES = ['active', 'disabled'] as const;

export function UsersTable() {
  const { t } = useDashboardI18n();
  const columns = useUserColumns();
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    name: parseAsString,
    role: parseAsString,
    account: parseAsStringLiteral(ACCOUNT_STATES)
  });
  const roles = useQuery(roleQueries.list());

  const { data, error } = useQuery(
    userQueries.list({
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      search: params.name?.trim() || undefined,
      roleId: params.role ?? undefined,
      disabled: params.account ? params.account === 'disabled' : undefined
    })
  );

  const { table } = useDataTable({
    data: data?.data ?? [],
    columns,
    pageCount: data?.meta.totalPages ?? -1,
    shallow: true,
    initialState: {
      columnPinning: { start: [], end: ['actions'] }
    }
  });

  if (error) return <p role='alert'>{error.message}</p>;
  if (!data) return <DataTableSkeleton columnCount={4} rowCount={10} filterCount={1} />;

  const roleItems = [
    { value: ALL, label: t.users.allRoles },
    ...(roles.data ?? []).map((role) => ({ value: role.id, label: role.name }))
  ];
  const accountItems = [
    { value: ALL, label: t.users.allAccounts },
    { value: 'active', label: t.users.active },
    { value: 'disabled', label: t.users.disabled }
  ];

  return (
    <DataTable table={table} totalItems={data.meta.total}>
      <DataTableToolbar table={table}>
        <FilterSelect
          label={t.users.filterByRole}
          items={roleItems}
          value={params.role ?? ALL}
          onChange={(value) => void setParams({ role: value === ALL ? null : value, page: 1 })}
        />
        <FilterSelect
          label={t.users.filterByAccount}
          items={accountItems}
          value={params.account ?? ALL}
          onChange={(value) =>
            void setParams({
              account: ACCOUNT_STATES.find((item) => item === value) ?? null,
              page: 1
            })
          }
        />
      </DataTableToolbar>
    </DataTable>
  );
}
