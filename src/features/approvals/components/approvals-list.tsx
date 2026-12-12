'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { stickyActions } from '@/components/sticky-actions';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { TableSearch } from '@/components/data-table/table-search';
import { TableCell, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LOCALE_TAGS } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { approvalMutations, approvalQueries } from '../api/queries';
import {
  APPROVAL_STATUSES,
  type Approval,
  type ApprovalStatus,
  type ApprovalType
} from '../api/types';
import { ApprovalStatusBadge } from './approval-status-badge';
import { RejectDialog } from './reject-dialog';
import { RequestSheet, type RequestAction } from './request-sheet';
import { ReviewSheet } from './review-sheet';

const PAGE_SIZES = [10, 20, 50];

/**
 * The requests of members, kept live by the stream in the header. With `own`, those of the
 * signed-in member: they are read and taken back, not decided.
 */
export function ApprovalsList({ own = false }: { own?: boolean }) {
  const [action, setAction] = useState<RequestAction | null>(null);
  const { locale, t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ApprovalStatus>('pending');
  const [type, setType] = useState<ApprovalType | undefined>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rejecting, setRejecting] = useState<Approval | null>(null);
  const [viewing, setViewing] = useState<Approval | null>(null);
  const summary = useQuery(approvalQueries.summary(own));
  const filters = {
    page,
    limit: pageSize,
    status,
    type,
    search: search.trim() || undefined
  };
  const { data, error } = useQuery(approvalQueries.list(filters, own));
  const withdraw = (item: Approval) =>
    setAction({ kind: 'withdraw', id: item.id, title: item.title });
  const approve = useMutation({
    ...approvalMutations.decide(),
    onSuccess: () => toast.success(t.approvals.approved),
    onError: (failure) => toast.error(failure.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: approvalQueries.all() })
  });

  // Only the types this user may decide are counted by the backend.
  const types = Object.entries(summary.data ?? {}) as [ApprovalType, number][];
  const total = types.reduce((sum, [, count]) => sum + count, 0);
  // The summary only counts pending requests, so the per-type counts show on that tab alone.
  const showCounts = status === 'pending';
  const filterButton = (value: ApprovalType | undefined, label: string, count: number) => (
    <Button
      key={value ?? 'all'}
      size='sm'
      variant={type === value ? 'default' : 'outline'}
      aria-pressed={type === value}
      onClick={() => {
        setType(value);
        setPage(1);
      }}
    >
      {label}
      {showCounts && <Badge variant='secondary'>{count}</Badge>}
    </Button>
  );

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <Tabs
          value={status}
          onValueChange={(value) => {
            setStatus(value as ApprovalStatus);
            setPage(1);
          }}
        >
          <TabsList className='group-data-horizontal/tabs:h-9'>
            {APPROVAL_STATUSES.map((value) => (
              <TabsTrigger key={value} value={value}>
                {t.approvals.statuses[value]}
                {value === 'pending' && total > 0 && (
                  <Badge variant='secondary' className='ml-1.5'>
                    {total}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <TableSearch
          className='sm:w-64'
          placeholder={own ? t.approvals.searchContent : t.approvals.search}
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </div>
      <div className='flex flex-wrap gap-2'>
        {filterButton(undefined, t.approvals.allTypes, total)}
        {types.map(([value, count]) => filterButton(value, t.approvals.types[value], count))}
      </div>

      <ListTable
        isLoading={!data}
        error={error}
        isEmpty={data?.data.length === 0}
        emptyText={own ? t.approvals.emptyOwn : t.approvals.empty}
        columns={[
          { header: t.approvals.request },
          { header: t.approvals.type },
          !own && { header: t.approvals.member },
          { header: t.approvals.submittedAt },
          { header: t.common.status },
          {
            header: t.common.actions,
            className: own ? stickyActions : 'text-right'
          }
        ]}
        pagination={
          data && (
            <TablePagination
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
        {data?.data.map((item) => (
          <TableRow key={item.id}>
            <TableCell className='max-w-80 whitespace-normal'>
              <p className='font-medium'>{item.title}</p>
              {item.note && <p className='text-muted-foreground text-xs'>{item.note}</p>}
              {item.withdrawNote && (
                <p className='text-muted-foreground text-xs'>
                  {t.approvals.withdrawReason}: {item.withdrawNote}
                </p>
              )}
              {item.reason && (
                <p className='text-destructive text-xs'>
                  {t.approvals.reason}: {item.reason}
                </p>
              )}
            </TableCell>
            <TableCell>{t.approvals.types[item.type]}</TableCell>
            {!own && <TableCell>{item.memberName}</TableCell>}
            <TableCell>{new Date(item.submittedAt).toLocaleString(LOCALE_TAGS[locale])}</TableCell>
            <TableCell>
              <ApprovalStatusBadge status={item.status} />
            </TableCell>
            <TableCell className={own ? stickyActions : undefined}>
              {own ? (
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant='ghost'
                        size='icon'
                        aria-label={`${t.common.openMenu}: ${item.title}`}
                      />
                    }
                  >
                    <Icons.ellipsis aria-hidden className='h-4 w-4' />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' className='w-48'>
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={() => setViewing(item)}>
                        <Icons.eye aria-hidden className='mr-2 h-4 w-4' />
                        {t.approvals.view}
                      </DropdownMenuItem>
                      {item.status === 'pending' && (
                        <DropdownMenuItem onClick={() => withdraw(item)}>
                          <Icons.close aria-hidden className='mr-2 h-4 w-4' />
                          {t.approvals.withdraw}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className='flex justify-end gap-2'>
                  <Button variant='ghost' size='sm' onClick={() => setViewing(item)}>
                    {t.approvals.view}
                  </Button>
                  {item.status === 'pending' && (
                    <>
                      <Button
                        size='sm'
                        disabled={approve.isPending}
                        onClick={() => approve.mutate({ id: item.id, status: 'approved' })}
                      >
                        {t.approvals.approve}
                      </Button>
                      <Button size='sm' variant='destructive' onClick={() => setRejecting(item)}>
                        {t.approvals.reject}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </TableCell>
          </TableRow>
        ))}
      </ListTable>
      {action && <RequestSheet action={action} onClose={() => setAction(null)} />}
      {viewing && (
        <ReviewSheet
          own={own}
          approval={viewing}
          onWithdraw={() => {
            setViewing(null);
            withdraw(viewing);
          }}
          approving={approve.isPending}
          onApprove={() => approve.mutate({ id: viewing.id, status: 'approved' })}
          onReject={() => {
            // One panel at a time: the dialog takes over.
            setViewing(null);
            setRejecting(viewing);
          }}
          onClose={() => setViewing(null)}
        />
      )}
      {rejecting && <RejectDialog approval={rejecting} onClose={() => setRejecting(null)} />}
    </div>
  );
}
