'use client';

import { stickyActions } from '@/components/sticky-actions';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { TableSearch } from '@/components/data-table/table-search';
import { TableCell, TableRow } from '@/components/ui/table';
import { ApprovalStatusBadge } from '@/features/approvals/components/approval-status-badge';
import { toSearchText } from '@/features/branches/components/branches-table';
import { portalQueries } from '@/features/portal/api/queries';
import { RequestSheet, type RequestAction } from '@/features/approvals/components/request-sheet';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { formatCount } from '@/i18n/format';
import { myContentQueries } from '../api';
import { BranchDetails } from './branch-details';

/** Where a member asks to join a branch. A member may be in several. */
export function BranchRequests() {
  const { locale, t } = useDashboardI18n();
  const [action, setAction] = useState<RequestAction | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [{ search, page, perPage }, setParams] = useQueryStates({
    search: parseAsString.withDefault(''),
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10)
  });
  const pageSize = Math.min(Math.max(perPage, 1), 100);
  const branches = useQuery(myContentQueries.branches());
  const requests = useQuery(myContentQueries.requests());
  const profile = useQuery(portalQueries.profile());

  if (branches.error) return <p role='alert'>{branches.error.message}</p>;
  if (profile.error) return <p role='alert'>{profile.error.message}</p>;
  if (!branches.data || !requests.data || !profile.data)
    return <Skeleton className='h-64 w-full' />;
  const mine = requests.data.filter((item) => item.type === 'branch_join');
  const joined = new Set(profile.data.branches);
  const viewing = branches.data.find((branch) => branch.id === viewingId);
  // The list is complete, so it is searched and paged here. The member's own branches come first.
  const wanted = toSearchText(search.trim());
  const shown = branches.data
    .filter(
      (branch) =>
        branch.status !== 'inactive' &&
        [branch.name, branch.scope].some((value) => value && toSearchText(value).includes(wanted))
    )
    .toSorted((a, b) => Number(joined.has(b.name)) - Number(joined.has(a.name)));
  const totalPages = Math.max(Math.ceil(shown.length / pageSize), 1);
  // The address may ask for a page that no longer exists.
  const current = Math.min(Math.max(page, 1), totalPages);
  const rows = shown.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div className='flex flex-col gap-3'>
      <ListTable
        isEmpty={rows.length === 0}
        emptyText={wanted ? t.table.noResults : t.branches.empty}
        toolbar={
          <TableSearch
            placeholder={t.approvals.searchBranches}
            value={search}
            onChange={(value) => void setParams({ search: value || null, page: null })}
          />
        }
        columns={[
          { header: t.branches.name },
          { header: t.branches.scope },
          { header: t.approvals.branchPhone },
          { header: t.approvals.branchEmail },
          { header: t.branches.leader },
          { header: t.branches.deputies },
          { header: t.branches.members },
          { header: t.common.status },
          { header: t.common.actions, className: stickyActions }
        ]}
        pagination={
          <TablePagination
            totalItems={shown.length}
            page={current}
            totalPages={totalPages}
            pageSize={pageSize}
            onPageChange={(next) => void setParams({ page: next })}
            onPageSizeChange={(size) => void setParams({ perPage: size, page: null })}
          />
        }
      >
        {rows.map((branch) => {
          const latest = mine.find((item) => item.targetId === branch.id);
          return (
            <TableRow key={branch.id}>
              <TableCell className='min-w-48 max-w-72 whitespace-normal'>
                <p className='font-medium'>{branch.name}</p>
                {branch.description && (
                  <p
                    className='text-muted-foreground line-clamp-2 text-xs'
                    title={branch.description}
                  >
                    {branch.description}
                  </p>
                )}
              </TableCell>
              <TableCell className='max-w-80 whitespace-normal'>{branch.scope || '—'}</TableCell>
              <TableCell className='whitespace-nowrap'>{branch.phone || '—'}</TableCell>
              <TableCell className='max-w-56 whitespace-normal wrap-anywhere'>
                {branch.email || '—'}
              </TableCell>
              <TableCell className='max-w-48 whitespace-normal'>
                {branch.leader?.name || '—'}
              </TableCell>
              <TableCell className='max-w-48 whitespace-normal'>
                {branch.deputies?.map((deputy) => deputy.name).join(', ') || '—'}
              </TableCell>
              <TableCell className='tabular-nums'>
                {formatCount(branch.memberCount, locale)}
              </TableCell>
              <TableCell className='max-w-64 whitespace-normal'>
                {joined.has(branch.name) ? (
                  <ApprovalStatusBadge status='approved' />
                ) : latest?.status === 'pending' || latest?.status === 'rejected' ? (
                  <ApprovalStatusBadge status={latest.status} />
                ) : (
                  '—'
                )}
                {latest?.status === 'rejected' && !joined.has(branch.name) && (
                  <p className='text-destructive mt-1 text-sm'>
                    {t.approvals.reason}: {latest.reason}
                  </p>
                )}
              </TableCell>
              <TableCell className={stickyActions}>
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant='ghost'
                        size='icon'
                        aria-label={`${t.common.openMenu}: ${branch.name}`}
                      />
                    }
                  >
                    <Icons.ellipsis aria-hidden className='h-4 w-4' />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' className='w-52'>
                    <DropdownMenuGroup>
                      <DropdownMenuItem onClick={() => setViewingId(branch.id)}>
                        <Icons.eye aria-hidden className='mr-2 h-4 w-4' />
                        {t.approvals.viewBranch}
                      </DropdownMenuItem>
                      {latest?.status === 'pending' ? (
                        <DropdownMenuItem
                          onClick={() =>
                            setAction({
                              kind: 'withdraw',
                              id: latest.id,
                              title: branch.name
                            })
                          }
                        >
                          <Icons.close aria-hidden className='mr-2 h-4 w-4' />
                          {t.approvals.withdraw}
                        </DropdownMenuItem>
                      ) : joined.has(branch.name) ? null : (
                        <DropdownMenuItem
                          onClick={() =>
                            setAction({
                              kind: 'send',
                              type: 'branch_join',
                              targetId: branch.id,
                              title: branch.name,
                              label: t.approvals.join
                            })
                          }
                        >
                          <Icons.send aria-hidden className='mr-2 h-4 w-4' />
                          {t.approvals.join}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          );
        })}
      </ListTable>
      {action && <RequestSheet action={action} onClose={() => setAction(null)} />}
      <Sheet open={Boolean(viewing)} onOpenChange={(open) => !open && setViewingId(null)}>
        <SheetContent className='w-full overflow-y-auto data-[side=right]:sm:max-w-xl'>
          <SheetHeader>
            <SheetTitle>{t.approvals.branchDetail}</SheetTitle>
            <SheetDescription>{viewing?.name}</SheetDescription>
          </SheetHeader>
          <div className='px-4 pb-4'>
            {viewing && (
              <BranchDetails
                key={viewing.id}
                id={viewing.id}
                own={joined.has(viewing.name)}
                onLeft={() => setViewingId(null)}
              />
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
