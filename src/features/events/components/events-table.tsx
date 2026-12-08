'use client';
import { ScheduleDialog } from '@/features/publishing/components/schedule-dialog';
import { ScheduleNote } from '@/features/publishing/components/schedule-note';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { DataTableViewOptions } from '@/components/data-table/data-table-view-options';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  RecordApprovalCell,
  useRecordDecision
} from '@/features/approvals/components/record-approval';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDataTable } from '@/hooks/use-data-table';
import { useDebounce } from '@/hooks/use-debounce';
import { TableSearch } from '@/components/data-table/table-search';
import { VisibilityConfirm } from '@/features/approvals/components/visibility-confirm';
import { ContentLocaleTabs, pickText, useContentLocale } from '@/components/content-locale-tabs';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { ApiError } from '@/lib/api-client';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { eventMutations, eventQueries } from '../api/queries';
import type { EventStatus, EventSummary } from '../api/types';
import { formatStart } from '../utils/format';
import { ALL, FilterSelect } from '@/components/filter-select';

/** Whether an event has begun, the moment the page opened. */
const TIMES = ['upcoming', 'past'] as const;

const STATUSES = ['draft', 'published'] as const;
/** The backend rejects larger pages. */
const MAX_PAGE_SIZE = 100;

export function EventsTable() {
  const { locale, t } = useDashboardI18n();
  const [contentLocale] = useContentLocale();
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    status: parseAsStringLiteral(STATUSES),
    search: parseAsString.withDefault(''),
    time: parseAsStringLiteral(TIMES)
  });
  const search = useDebounce(params.search, 300).trim();
  // Taken once, so the query key stays the same from one render to the next.
  const [now] = useState(() => new Date().toISOString());
  const events = useQuery(
    eventQueries.list({
      page: Math.max(params.page, 1),
      limit: Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE),
      status: params.status ?? undefined,
      search: search || undefined,
      from: params.time === 'upcoming' ? now : undefined,
      to: params.time === 'past' ? now : undefined
    })
  );

  const columns = useMemo<ColumnDef<DataTableFeatures, EventSummary>[]>(() => {
    // One piece of information per column. `meta.label` names the column in the view options.
    const textColumn = (
      id: string,
      label: string,
      size: number,
      value: (event: EventSummary) => string
    ): ColumnDef<DataTableFeatures, EventSummary> => ({
      id,
      accessorFn: value,
      header: label,
      meta: { label },
      size,
      cell: ({ row }) => {
        const text = value(row.original);
        return (
          <span className='line-clamp-2 whitespace-normal' title={text || undefined}>
            {text || '—'}
          </span>
        );
      }
    });

    return [
      {
        id: 'cover',
        accessorFn: (event) => event.coverImageUrl,
        header: t.events.cover,
        meta: { label: t.events.cover },
        size: 128,
        cell: ({ row: { original: event } }) =>
          event.coverImageUrl ? (
            <Image
              src={event.coverImageUrl}
              alt=''
              width={96}
              height={54}
              unoptimized
              className='bg-muted aspect-video w-24 rounded-md object-cover'
            />
          ) : (
            <span className='bg-muted flex aspect-video w-24 items-center justify-center rounded-md'>
              <Icons.calendar className='text-muted-foreground size-5' />
            </span>
          )
      },
      {
        id: 'title',
        accessorFn: (event) => pickText(event.title, contentLocale),
        header: t.events.event,
        meta: { label: t.events.event },
        size: 280,
        enableHiding: false,
        cell: ({ row: { original: event } }) => (
          <Link
            href={`/dashboard/events/${event.id}`}
            className='line-clamp-2 font-medium whitespace-normal hover:underline'
          >
            {pickText(event.title, contentLocale)}
          </Link>
        )
      },
      {
        id: 'approval',
        accessorFn: (event) => event.approvalStatus,
        header: t.approvals.approvalState,
        meta: { label: t.approvals.approvalState },
        size: 170,
        cell: ({ row }) => <RecordApprovalCell record={row.original} />
      },
      {
        id: 'status',
        accessorFn: (event) => event.status,
        header: t.approvals.publicState,
        meta: { label: t.approvals.publicState },
        size: 170,
        cell: ({ row }) => (
          <div>
            <Badge variant={row.original.status === 'published' ? 'default' : 'outline'}>
              {t.events.status[row.original.status]}
            </Badge>
            <ScheduleNote schedule={row.original.schedule} />
          </div>
        )
      },
      textColumn('startAt', t.events.startAt, 180, (event) => formatStart(event.startAt, locale)),
      textColumn('endAt', t.events.endAt, 180, (event) => formatStart(event.endAt, locale)),
      textColumn('venue', t.events.venue, 240, (event) => pickText(event.venue, contentLocale)),
      textColumn('city', t.events.city, 150, (event) => pickText(event.city, contentLocale)),
      {
        id: 'registration',
        accessorFn: (event) => event.registrationOpen,
        header: t.events.registration,
        meta: { label: t.events.registration },
        size: 150,
        cell: ({ row }) => (
          <Badge variant={row.original.registrationOpen ? 'outline' : 'secondary'}>
            {row.original.registrationOpen
              ? t.events.registrationOpen
              : t.events.registrationClosed}
          </Badge>
        )
      },
      textColumn('description', t.events.summary, 300, (event) =>
        pickText(event.description, contentLocale)
      ),
      textColumn('createdAt', t.events.createdAt, 180, (event) =>
        formatStart(event.createdAt, locale)
      ),
      textColumn('updatedAt', t.events.updatedAt, 180, (event) =>
        formatStart(event.updatedAt, locale)
      ),
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t.common.actions}</span>,
        size: 64,
        cell: ({ row }) => <EventActions event={row.original} />
      }
    ];
  }, [contentLocale, locale, t]);

  const { table } = useDataTable({
    data: events.data?.data ?? [],
    columns,
    pageCount: events.data?.meta.totalPages ?? -1,
    getRowId: (event) => event.id,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  // Removing the only event of the last page would otherwise leave an empty page behind.
  const totalPages = events.data?.meta.totalPages;
  const isPastEnd = !events.isPlaceholderData && !!totalPages && params.page > totalPages;
  useEffect(() => {
    if (isPastEnd) void setParams({ page: totalPages });
  }, [isPastEnd, totalPages, setParams]);

  const statusItems = [
    { value: ALL, label: t.events.allStatuses },
    ...Object.entries(t.events.status).map(([value, label]) => ({ value, label }))
  ];
  const timeItems = [
    { value: ALL, label: t.events.anyTime },
    ...TIMES.map((value) => ({ value, label: t.events[value] }))
  ];
  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap gap-2'>
        <TableSearch
          placeholder={t.table.search}
          value={params.search}
          onChange={(value) => void setParams({ search: value || null, page: 1 })}
        />
        <FilterSelect
          label={t.events.filterByStatus}
          items={statusItems}
          value={params.status ?? ALL}
          onChange={(value) =>
            void setParams({ status: value === ALL ? null : (value as EventStatus), page: 1 })
          }
        />
        <FilterSelect
          label={t.events.filterByTime}
          items={timeItems}
          value={params.time ?? ALL}
          onChange={(value) =>
            void setParams({ time: TIMES.find((item) => item === value) ?? null, page: 1 })
          }
        />
        <ContentLocaleTabs />
        <DataTableViewOptions table={table} />
      </div>
      {events.error ? (
        <p role='alert'>{events.error.message}</p>
      ) : !events.data ? (
        <DataTableSkeleton columnCount={9} rowCount={10} filterCount={0} />
      ) : (
        // Its rows are memoized: another language needs them drawn again.
        <DataTable key={contentLocale} table={table} totalItems={events.data?.meta.total} />
      )}
    </div>
  );
}

function EventActions({ event }: { event: EventSummary }) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  const [contentLocale] = useContentLocale();
  const title = pickText(event.title, contentLocale);
  const decision = useRecordDecision(event);
  const [toggleOpen, setToggleOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const isPublished = event.status === 'published';
  const statusMutation = useMutation({
    ...eventMutations.setStatus(),
    onSuccess: (_, { status }) =>
      toast.success(status === 'published' ? t.events.published : t.events.unpublished),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setToggleOpen(false);
      return queryClient.invalidateQueries({ queryKey: eventQueries.all() });
    }
  });
  const deleteMutation = useMutation({
    ...eventMutations.delete(),
    onSuccess: () => toast.success(t.events.deleted),
    // The only conflict of a deletion is an event that still has registrations.
    onError: (error) =>
      toast.error(
        error instanceof ApiError && error.status === 409
          ? t.events.hasRegistrations
          : error.message
      ),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({ queryKey: eventQueries.all() });
    }
  });

  return (
    <div className='flex justify-end'>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={
            <Button variant='ghost' size='icon' aria-label={`${t.common.openMenu}: ${title}`} />
          }
        >
          <Icons.ellipsis className='h-4 w-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-52'>
          <DropdownMenuGroup>
            {decision.items}
            <DropdownMenuItem onClick={() => setToggleOpen(true)}>
              {isPublished ? (
                <Icons.eyeOff aria-hidden className='mr-2 h-4 w-4' />
              ) : (
                <Icons.eye aria-hidden className='mr-2 h-4 w-4' />
              )}
              {isPublished ? t.approvals.hide : t.approvals.show}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setScheduleOpen(true)}>
              <Icons.clock aria-hidden className='mr-2 h-4 w-4' />
              {t.publishing.schedule}
            </DropdownMenuItem>
            {can(PERMISSIONS.eventRegistrationRead) && (
              <DropdownMenuItem
                render={
                  <Link
                    href={`/dashboard/events/${event.id}/registrations`}
                    aria-label={t.events.registrations}
                  />
                }
              >
                <Icons.teams className='mr-2 h-4 w-4' /> {t.events.registrations}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              render={
                <Link href={`/dashboard/events/${event.id}`} aria-label={t.events.editEvent} />
              }
            >
              <Icons.edit className='mr-2 h-4 w-4' /> {t.events.editEvent}
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem variant='destructive' onClick={() => setDeleteOpen(true)}>
              <Icons.trash className='mr-2 h-4 w-4' /> {t.common.delete}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {decision.dialog}
      {scheduleOpen && (
        <ScheduleDialog
          open
          onOpenChange={setScheduleOpen}
          type='event'
          targetId={event.id}
          name={title}
          schedule={event.schedule}
        />
      )}
      <VisibilityConfirm
        open={toggleOpen}
        publishing={!isPublished}
        name={title}
        loading={statusMutation.isPending}
        onClose={() => setToggleOpen(false)}
        onConfirm={() =>
          statusMutation.mutate({ id: event.id, status: isPublished ? 'draft' : 'published' })
        }
      />
      <AlertModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate(event.id)}
        loading={deleteMutation.isPending}
        title={interpolate(t.common.confirmDelete, { name: title })}
        description={t.events.deleteHint}
        confirmLabel={t.common.delete}
      />
    </div>
  );
}
