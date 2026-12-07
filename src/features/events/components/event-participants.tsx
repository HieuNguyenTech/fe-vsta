'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { TableSearch } from '@/components/data-table/table-search';
import { TableCell, TableRow } from '@/components/ui/table';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDebounce } from '@/hooks/use-debounce';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { eventQueries } from '../api/queries';
import { REGISTRATION_STATUSES, type RegistrationStatus } from '../api/types';
import { ALL, FilterSelect } from '@/components/filter-select';
import { RegistrationActions } from './registration-actions';

const PAGE_SIZES = [5, 10, 20, 50];

/**
 * The nested table of one event: the people who registered, with its own search,
 * filter and pages.
 */
export function EventParticipants({ eventId, title }: { eventId: string; title: string }) {
  const { locale, t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.eventRegistrationManage);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<RegistrationStatus | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const debouncedSearch = useDebounce(search, 300);
  const registrations = useQuery(
    eventQueries.registrations(eventId, {
      page,
      limit: pageSize,
      status: status ?? undefined,
      search: debouncedSearch.trim() || undefined
    })
  );
  const label = interpolate(t.registrations.participantsOf, { name: title });

  // Removing the only row of the last page would otherwise leave an empty page behind.
  const totalPages = registrations.data?.meta.totalPages;
  if (!registrations.isPlaceholderData && totalPages && page > totalPages) setPage(totalPages);

  const statusItems = [
    { value: ALL, label: t.events.allStatuses },
    ...REGISTRATION_STATUSES.map((value) => ({
      value,
      label: t.registrations.statuses[value]
    }))
  ];
  const data = registrations.data;

  return (
    <ListTable
      className='gap-2'
      aria-label={label}
      isLoading={!data}
      error={registrations.error}
      isEmpty={data?.data.length === 0}
      emptyText={
        status || debouncedSearch.trim() ? t.table.noResults : t.registrations.noParticipants
      }
      toolbar={
        <>
          <TableSearch
            placeholder={t.registrations.search}
            value={search}
            // Another search or filter has other pages: start from the first one.
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
          />
          <FilterSelect
            label={t.events.filterByStatus}
            items={statusItems}
            value={status ?? ALL}
            onChange={(value) => {
              setStatus(value === ALL ? null : (value as RegistrationStatus));
              setPage(1);
            }}
          />
        </>
      }
      columns={[
        { header: t.registrations.name },
        { header: t.registrations.email },
        { header: t.registrations.attendees },
        { header: t.common.status },
        { header: t.registrations.createdAt },
        canManage && {
          header: <span className='sr-only'>{t.common.actions}</span>
        }
      ]}
      pagination={
        data && (
          <TablePagination
            label={label}
            totalItems={data.meta.total}
            page={page}
            totalPages={data.meta.totalPages}
            pageSize={pageSize}
            pageSizeOptions={PAGE_SIZES}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        )
      }
    >
      {data?.data.map((registration) => (
        <TableRow key={registration.id}>
          <TableCell>
            <div className='flex flex-col'>
              <span className='font-medium'>{registration.name}</span>
              <span className='text-muted-foreground text-xs'>{registration.organization}</span>
            </div>
          </TableCell>
          <TableCell>{registration.email}</TableCell>
          <TableCell>{registration.attendees}</TableCell>
          <TableCell>
            <Badge variant={registration.status === 'registered' ? 'default' : 'secondary'}>
              {t.registrations.statuses[registration.status]}
            </Badge>
          </TableCell>
          <TableCell>
            {new Date(registration.createdAt).toLocaleString(LOCALE_TAGS[locale], {
              timeZone: 'Asia/Ho_Chi_Minh'
            })}
          </TableCell>
          {canManage && (
            <TableCell>
              <RegistrationActions registration={registration} />
            </TableCell>
          )}
        </TableRow>
      ))}
    </ListTable>
  );
}
