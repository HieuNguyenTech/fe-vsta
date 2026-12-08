'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { MAX_SEARCH_LENGTH, TableSearch } from '@/components/data-table/table-search';
import { ALL, FilterSelect } from '@/components/filter-select';
import { pickText } from '@/components/content-locale-tabs';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableCell, TableRow } from '@/components/ui/table';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDebounce } from '@/hooks/use-debounce';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { downloadFile } from '@/lib/csv';
import { eventQueries } from '../api/queries';
import { exportRegistrations } from '../api/service';
import { REGISTRATION_STATUSES } from '../api/types';
import { registrationsWorkbook } from '../registration-sheet';
import { formatStart } from '../utils/format';
import { RegistrationActions } from './registration-actions';

const PAGE_SIZES = [10, 20, 50];
/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;
/** The events offered in the filter: the latest ones. */
const EVENT_OPTIONS = 100;

/** Every registration in one table, filtered by event, status and text, and exported to Excel. */
export function AllRegistrationsTable() {
  const { locale, t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.eventRegistrationManage);
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(PAGE_SIZES[0]),
    search: parseAsString.withDefault(''),
    status: parseAsStringLiteral(REGISTRATION_STATUSES),
    eventId: parseAsString
  });
  const page = Math.max(params.page, 1);
  const pageSize = Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE);
  const search = useDebounce(params.search, 300).trim().slice(0, MAX_SEARCH_LENGTH) || undefined;
  const filters = {
    eventId: params.eventId ?? undefined,
    status: params.status ?? undefined,
    search
  };
  const registrations = useQuery(
    eventQueries.allRegistrations({ ...filters, page, limit: pageSize })
  );
  const events = useQuery(eventQueries.registrationEvents({ page: 1, limit: EVENT_OPTIONS }));
  const [exporting, setExporting] = useState(false);

  // A page number from the URL, or the last row removed, may leave the page past the end.
  const totalPages = registrations.data?.meta.totalPages;
  const isPastEnd = !registrations.isPlaceholderData && !!totalPages && page > totalPages;
  useEffect(() => {
    if (isPastEnd) void setParams({ page: totalPages });
  }, [isPastEnd, totalPages, setParams]);

  async function handleExport() {
    setExporting(true);
    try {
      const rows = await exportRegistrations(filters);
      if (rows.length === 0) {
        toast.info(t.registrations.exportEmpty);
        return;
      }
      const date = new Date().toISOString().slice(0, 10);
      downloadFile(registrationsWorkbook(rows), `dang-ky-su-kien-${date}.xlsx`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t.registrations.exportError);
    } finally {
      setExporting(false);
    }
  }

  const eventItems = [
    { value: ALL, label: t.registrations.allEvents },
    ...(events.data?.data ?? []).map((event) => ({
      value: event.id,
      label: pickText(event.title, locale)
    }))
  ];
  const statusItems = [
    { value: ALL, label: t.events.allStatuses },
    ...REGISTRATION_STATUSES.map((value) => ({ value, label: t.registrations.statuses[value] }))
  ];
  const data = registrations.data;
  const isFiltered = !!(filters.eventId || filters.status || search);

  return (
    <ListTable
      className='flex-1'
      aria-label={t.registrations.title}
      isLoading={!data}
      error={registrations.error}
      isEmpty={data?.data.length === 0}
      emptyText={isFiltered ? t.table.noResults : t.registrations.noParticipants}
      toolbar={
        <>
          <TableSearch
            placeholder={t.registrations.search}
            value={params.search}
            // Another search or filter has other pages: start from the first one.
            onChange={(value) => void setParams({ search: value || null, page: 1 })}
          />
          <FilterSelect
            label={t.registrations.filterByEvent}
            items={eventItems}
            value={params.eventId ?? ALL}
            onChange={(value) => void setParams({ eventId: value === ALL ? null : value, page: 1 })}
          />
          <FilterSelect
            label={t.events.filterByStatus}
            items={statusItems}
            value={params.status ?? ALL}
            onChange={(value) =>
              void setParams({
                status: value === ALL ? null : (value as (typeof REGISTRATION_STATUSES)[number]),
                page: 1
              })
            }
          />
          <Button
            variant='outline'
            className='ml-auto'
            onClick={() => void handleExport()}
            disabled={exporting}
          >
            <Icons.download aria-hidden className='size-4' />
            {t.registrations.export}
          </Button>
        </>
      }
      columns={[
        { header: t.registrations.name },
        { header: t.registrations.organization },
        { header: t.registrations.email },
        { header: t.registrations.event },
        { header: t.registrations.eventTime },
        { header: t.registrations.attendees },
        { header: t.common.status },
        { header: t.registrations.createdAt },
        canManage && { header: <span className='sr-only'>{t.common.actions}</span> }
      ]}
      pagination={
        data && (
          <TablePagination
            label={t.registrations.title}
            totalItems={data.meta.total}
            page={page}
            totalPages={data.meta.totalPages}
            pageSize={pageSize}
            pageSizeOptions={PAGE_SIZES}
            onPageChange={(next) => void setParams({ page: next })}
            onPageSizeChange={(size) => void setParams({ perPage: size, page: 1 })}
          />
        )
      }
    >
      {data?.data.map((registration) => (
        <TableRow key={registration.id}>
          <TableCell className='font-medium'>{registration.name}</TableCell>
          <TableCell className='max-w-56 whitespace-normal'>{registration.organization}</TableCell>
          <TableCell>{registration.email}</TableCell>
          <TableCell className='max-w-72 whitespace-normal'>
            {registration.event ? (
              <span className='line-clamp-2'>{pickText(registration.event.title, locale)}</span>
            ) : (
              <span className='text-muted-foreground'>—</span>
            )}
          </TableCell>
          <TableCell>
            {registration.event ? formatStart(registration.event.startAt, locale) : '—'}
          </TableCell>
          <TableCell className='tabular-nums'>{registration.attendees}</TableCell>
          <TableCell>
            <Badge variant={registration.status === 'registered' ? 'default' : 'secondary'}>
              {t.registrations.statuses[registration.status]}
            </Badge>
          </TableCell>
          <TableCell>
            {new Date(registration.createdAt).toLocaleString(LOCALE_TAGS[locale], {
              timeZone: 'Asia/Ho_Chi_Minh',
              dateStyle: 'short',
              timeStyle: 'short'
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
