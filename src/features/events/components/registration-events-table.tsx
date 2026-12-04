'use client';

import { Fragment, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useDebounce } from '@/hooks/use-debounce';
import { ContentLocaleTabs, pickText, useContentLocale } from '@/components/content-locale-tabs';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { formatCount, interpolate } from '@/i18n/format';
import { cn } from '@/lib/utils';
import { eventQueries } from '../api/queries';
import type { RegistrationEvent } from '../api/types';
import { formatStart, formatTimeRange } from '../utils/format';
import { EventParticipants } from './event-participants';
import { ListPagination } from './list-pagination';

const PAGE_SIZES = [10, 20, 50];
/** The backend rejects larger pages and longer searches. */
const MAX_PAGE_SIZE = 100;
const MAX_SEARCH_LENGTH = 100;
const COLUMN_COUNT = 4;

/** The events, each opening a nested table of the people who registered. */
export function RegistrationEventsTable() {
  const { t } = useDashboardI18n();
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(PAGE_SIZES[0]),
    search: parseAsString.withDefault('')
  });
  const page = Math.max(params.page, 1);
  const pageSize = Math.min(Math.max(params.perPage, 1), MAX_PAGE_SIZE);
  const search = useDebounce(params.search, 300);
  const events = useQuery(
    eventQueries.registrationEvents({
      page,
      limit: pageSize,
      search: search.trim().slice(0, MAX_SEARCH_LENGTH) || undefined
    })
  );
  // Several events can be open at once.
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) =>
    setOpenIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // A page number from the URL may be past the end.
  const totalPages = events.data?.meta.totalPages;
  const isPastEnd = !events.isPlaceholderData && !!totalPages && page > totalPages;
  useEffect(() => {
    if (isPastEnd) void setParams({ page: totalPages });
  }, [isPastEnd, totalPages, setParams]);

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap items-center gap-2'>
        <Input
          type='search'
          aria-label={t.registrations.searchEvents}
          placeholder={t.registrations.searchEvents}
          maxLength={MAX_SEARCH_LENGTH}
          className='w-full sm:max-w-xs'
          value={params.search}
          // Another search has other pages: start from the first one.
          onChange={(e) => void setParams({ search: e.target.value || null, page: 1 })}
        />
        <ContentLocaleTabs />
      </div>

      {events.error ? (
        <p role='alert'>{events.error.message}</p>
      ) : !events.data ? (
        <DataTableSkeleton columnCount={COLUMN_COUNT} rowCount={10} filterCount={0} />
      ) : (
        <>
          <div className='overflow-hidden rounded-lg border'>
            <Table>
              <TableHeader className='bg-muted'>
                <TableRow>
                  <TableHead>{t.registrations.event}</TableHead>
                  <TableHead>{t.events.time}</TableHead>
                  <TableHead>{t.common.status}</TableHead>
                  <TableHead>{t.registrations.seatsTaken}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.data.data.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={COLUMN_COUNT} className='h-24 text-center'>
                      {search.trim() ? t.table.noResults : t.table.noRows}
                    </TableCell>
                  </TableRow>
                )}
                {events.data.data.map((event) => (
                  <EventRows
                    key={event.id}
                    event={event}
                    isOpen={openIds.has(event.id)}
                    onToggle={() => toggle(event.id)}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
          <ListPagination
            label={t.registrations.eventPages}
            total={interpolate(t.registrations.totalEvents, { count: events.data.meta.total })}
            page={page}
            totalPages={events.data.meta.totalPages}
            pageSize={pageSize}
            pageSizeOptions={PAGE_SIZES}
            onPageChange={(next) => void setParams({ page: next })}
            onPageSizeChange={(size) => void setParams({ perPage: size, page: 1 })}
          />
        </>
      )}
    </div>
  );
}

/** The row of an event and, when open, the row holding its participants. */
function EventRows({
  event,
  isOpen,
  onToggle
}: {
  event: RegistrationEvent;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { locale, t } = useDashboardI18n();
  const [contentLocale] = useContentLocale();
  const title = pickText(event.title, contentLocale);
  const panelId = `participants-${event.id}`;
  const taken = formatCount(event.registeredCount, locale);

  return (
    <Fragment>
      <TableRow>
        <TableCell className='whitespace-normal'>
          <Button
            variant='ghost'
            className='h-auto min-w-64 justify-start gap-2 px-2 py-1.5 text-left whitespace-normal'
            aria-expanded={isOpen}
            aria-controls={isOpen ? panelId : undefined}
            onClick={onToggle}
          >
            <Icons.chevronRight
              aria-hidden
              className={cn('size-4 shrink-0 transition-transform', isOpen && 'rotate-90')}
            />
            <span className='line-clamp-2 font-medium'>{title}</span>
          </Button>
        </TableCell>
        <TableCell>
          <div className='flex flex-col'>
            <span>{formatStart(event.startAt, locale)}</span>
            <span className='text-muted-foreground text-xs'>
              {formatTimeRange(event.startAt, event.endAt, locale)}
            </span>
          </div>
        </TableCell>
        <TableCell>
          <div className='flex flex-col items-start gap-1'>
            <Badge variant={event.status === 'published' ? 'default' : 'secondary'}>
              {t.events.status[event.status]}
            </Badge>
            {event.registrationOpen && <Badge variant='outline'>{t.events.registrationOpen}</Badge>}
          </div>
        </TableCell>
        <TableCell className='tabular-nums'>
          {event.capacity === null ? taken : `${taken} / ${formatCount(event.capacity, locale)}`}
        </TableCell>
      </TableRow>
      {isOpen && (
        <TableRow id={panelId} className='hover:bg-transparent has-aria-expanded:bg-transparent'>
          <TableCell colSpan={COLUMN_COUNT} className='bg-muted/30 p-3 sm:pl-10'>
            <EventParticipants eventId={event.id} title={title} />
          </TableCell>
        </TableRow>
      )}
    </Fragment>
  );
}
