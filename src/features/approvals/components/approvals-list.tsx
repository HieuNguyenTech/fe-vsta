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
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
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
import { ListPagination } from './list-pagination';
import { RejectDialog } from './reject-dialog';
import { RequestSheet, type RequestAction } from './request-sheet';
import { ReviewSheet } from './review-sheet';

const LIMIT = 20;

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
  const [rejecting, setRejecting] = useState<Approval | null>(null);
  const [viewing, setViewing] = useState<Approval | null>(null);
  const summary = useQuery(approvalQueries.summary(own));
  const filters = { page, limit: LIMIT, status, type, search: search.trim() || undefined };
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
      <Badge variant='secondary'>{count}</Badge>
    </Button>
  );

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap gap-2'>
        {filterButton(undefined, t.approvals.allTypes, total)}
        {types.map(([value, count]) => filterButton(value, t.approvals.types[value], count))}
      </div>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <Tabs
          value={status}
          onValueChange={(value) => {
            setStatus(value as ApprovalStatus);
            setPage(1);
          }}
        >
          <TabsList>
            {APPROVAL_STATUSES.map((value) => (
              <TabsTrigger key={value} value={value}>
                {t.approvals.statuses[value]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Input
          type='search'
          className='w-full sm:w-64'
          aria-label={own ? t.approvals.searchContent : t.approvals.search}
          placeholder={own ? t.approvals.searchContent : t.approvals.search}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
      </div>

      {error ? (
        <p role='alert'>{error.message}</p>
      ) : !data ? (
        <Skeleton className='h-64 w-full' />
      ) : data.data.length === 0 ? (
        <p className='text-muted-foreground text-sm'>
          {own ? t.approvals.emptyOwn : t.approvals.empty}
        </p>
      ) : (
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.approvals.request}</TableHead>
                <TableHead>{t.approvals.type}</TableHead>
                {!own && <TableHead>{t.approvals.member}</TableHead>}
                <TableHead>{t.approvals.submittedAt}</TableHead>
                <TableHead>{t.common.status}</TableHead>
                <TableHead className={own ? stickyActions : 'text-right'}>
                  {t.common.actions}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.data.map((item) => (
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
                  <TableCell>
                    {new Date(item.submittedAt).toLocaleString(LOCALE_TAGS[locale])}
                  </TableCell>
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
                            <Button
                              size='sm'
                              variant='destructive'
                              onClick={() => setRejecting(item)}
                            >
                              {t.approvals.reject}
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {data && <ListPagination page={page} totalPages={data.meta.totalPages} onChange={setPage} />}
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
