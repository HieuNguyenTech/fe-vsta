'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { TablePagination } from '@/components/data-table/table-pagination';
import { TableSearch } from '@/components/data-table/table-search';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { memberQueries } from '@/features/members/api/queries';
import { useDebounce } from '@/hooks/use-debounce';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { cn } from '@/lib/utils';
import { branchMutations, branchQueries } from '../api/queries';
import { MAX_BRANCH_ASSIGNMENT, type Branch, type BranchMember } from '../api/types';

const PAGE_SIZES = [10, 20, 50];

/** Who is in a branch, and who can be added to it. Open while there is a branch. */
export function BranchMembersDialog({
  branch,
  onClose
}: {
  branch: Branch | undefined;
  onClose: () => void;
}) {
  return (
    <Dialog open={!!branch} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='flex max-h-[90vh] flex-col sm:max-w-2xl'>
        {/* The key starts the lists afresh for another branch. */}
        {branch && <BranchMembers key={branch.id} branch={branch} />}
      </DialogContent>
    </Dialog>
  );
}

function BranchMembers({ branch }: { branch: Branch }) {
  const { t } = useDashboardI18n();
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.memberManage);
  const [tab, setTab] = useState('members');

  return (
    <>
      <DialogHeader>
        <DialogTitle>{branch.name}</DialogTitle>
        <DialogDescription>
          {interpolate(t.branches.memberCount, { count: branch.memberCount })}
        </DialogDescription>
      </DialogHeader>
      <div className='-mx-4 min-h-0 flex-1 overflow-y-auto px-4'>
        {canManage ? (
          <Tabs value={tab} onValueChange={(value) => setTab(String(value))}>
            <TabsList>
              <TabsTrigger value='members'>{t.branches.members}</TabsTrigger>
              <TabsTrigger value='add'>{t.branches.addMembers}</TabsTrigger>
            </TabsList>
            <TabsContent value='members' className='pt-3'>
              <CurrentMembers branch={branch} canManage />
            </TabsContent>
            <TabsContent value='add' className='pt-3'>
              <Candidates branch={branch} onAdded={() => setTab('members')} />
            </TabsContent>
          </Tabs>
        ) : (
          <CurrentMembers branch={branch} canManage={false} />
        )}
      </div>
    </>
  );
}

/** A search box with its page of results. */
function useMemberSearch() {
  const [text, setText] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(PAGE_SIZES[0]);
  const search = useDebounce(text, 300).trim() || undefined;

  return {
    text,
    filters: { page, limit, search },
    // Another search or page size has other pages: start from the first one.
    setText: (value: string) => {
      setText(value);
      setPage(1);
    },
    setLimit: (value: number) => {
      setLimit(value);
      setPage(1);
    },
    setPage
  };
}

function CurrentMembers({ branch, canManage }: { branch: Branch; canManage: boolean }) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const state = useMemberSearch();
  const query = useQuery(branchQueries.members(branch.id, state.filters));
  const [removing, setRemoving] = useState<BranchMember | null>(null);

  const remove = useMutation({
    ...branchMutations.removeMember(),
    onSuccess: () => toast.success(t.branches.memberRemoved),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setRemoving(null);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: branchQueries.all() }),
        queryClient.invalidateQueries({ queryKey: memberQueries.all() })
      ]);
    }
  });

  return (
    <>
      <MemberPage
        state={state}
        query={query}
        empty={state.filters.search ? t.table.noResults : t.branches.noMembers}
      >
        {(member) => (
          <li key={member.id} className='flex items-start gap-3 p-3'>
            <MemberSummary member={member} />
            {canManage && (
              <Button
                variant='ghost'
                size='icon'
                aria-label={interpolate(t.branches.removeMember, {
                  name: member.name
                })}
                onClick={() => setRemoving(member)}
              >
                <Icons.close aria-hidden className='size-4' />
              </Button>
            )}
          </li>
        )}
      </MemberPage>
      <AlertModal
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate({ id: branch.id, memberId: removing.id })}
        loading={remove.isPending}
        title={interpolate(t.branches.confirmRemove, {
          name: removing?.name ?? ''
        })}
        description={interpolate(t.branches.confirmRemoveDescription, {
          branch: branch.name
        })}
        confirmLabel={t.branches.remove}
      />
    </>
  );
}

function Candidates({ branch, onAdded }: { branch: Branch; onAdded: () => void }) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const state = useMemberSearch();
  const query = useQuery(branchQueries.candidates(branch.id, state.filters));
  // Kept across searches and pages, to gather members from several of them.
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const isFull = selected.size >= MAX_BRANCH_ASSIGNMENT;

  const toggle = (id: string, checked: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });

  const add = useMutation({
    ...branchMutations.addMembers(),
    onSuccess: (_, { memberIds }) => {
      toast.success(interpolate(t.branches.membersAdded, { count: memberIds.length }));
      onAdded();
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      // Also after a failure: a chosen record may no longer be a member.
      setSelected(new Set());
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: branchQueries.all() }),
        queryClient.invalidateQueries({ queryKey: memberQueries.all() })
      ]);
    }
  });

  return (
    <div className='flex flex-col gap-3'>
      <p className='text-muted-foreground text-sm'>{t.branches.addHint}</p>
      <MemberPage
        state={state}
        query={query}
        empty={state.filters.search ? t.table.noResults : t.branches.noCandidates}
      >
        {(member) => {
          const checked = selected.has(member.id);

          return (
            <li key={member.id}>
              <label className='hover:bg-muted/50 flex cursor-pointer items-start gap-3 p-3'>
                <Checkbox
                  className='mt-0.5'
                  checked={checked}
                  disabled={add.isPending || (isFull && !checked)}
                  onCheckedChange={(next) => toggle(member.id, next === true)}
                />
                <div className='flex min-w-0 flex-1 flex-col gap-2'>
                  <MemberSummary member={member} />
                  {Boolean(member.branches?.length) && (
                    <Badge variant='outline' className='max-w-full self-start'>
                      <span className='truncate'>
                        {interpolate(t.branches.currentBranch, {
                          branch: member.branches?.join(', ') ?? ''
                        })}
                      </span>
                    </Badge>
                  )}
                </div>
              </label>
            </li>
          );
        }}
      </MemberPage>
      <div className='bg-background sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t pt-3'>
        <span role='status' className='text-muted-foreground text-sm'>
          {interpolate(t.table.selected, { count: selected.size })}
        </span>
        <LoadingButton
          loading={add.isPending}
          disabled={selected.size === 0}
          onClick={() => add.mutate({ id: branch.id, memberIds: [...selected] })}
        >
          {t.branches.addSelected}
        </LoadingButton>
      </div>
    </div>
  );
}

function MemberSummary({ member }: { member: BranchMember }) {
  const { t } = useDashboardI18n();

  return (
    <span className='flex min-w-0 flex-1 flex-col gap-1'>
      <span className='flex flex-wrap items-center gap-x-2 gap-y-1'>
        <span className='text-sm font-medium break-words'>{member.name}</span>
        <Badge variant='secondary'>{t.members.types[member.applicantType]}</Badge>
      </span>
      {member.province && <MemberLine icon={Icons.mapPin}>{member.province}</MemberLine>}
      {member.email && <MemberLine icon={Icons.mail}>{member.email}</MemberLine>}
      {member.phone && (
        <MemberLine icon={Icons.phone} className='tabular-nums'>
          {member.phone}
        </MemberLine>
      )}
    </span>
  );
}

function MemberLine({
  icon: Icon,
  className,
  children
}: {
  icon: typeof Icons.mail;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className='text-muted-foreground flex items-start gap-1.5 text-xs'>
      <Icon aria-hidden className='mt-0.5 size-3.5 shrink-0' />
      <span className={cn('min-w-0 break-all', className)}>{children}</span>
    </span>
  );
}

/** The search box, one page of members and its page controls. */
function MemberPage({
  state,
  query,
  empty,
  children
}: {
  state: ReturnType<typeof useMemberSearch>;
  query: {
    data?: {
      data: BranchMember[];
      meta: { total: number; totalPages: number };
    };
    error: Error | null;
    isPlaceholderData: boolean;
  };
  empty: string;
  children: (member: BranchMember) => React.ReactNode;
}) {
  const { t } = useDashboardI18n();
  const { data, error, isPlaceholderData } = query;
  const { page, limit } = state.filters;

  // Moving members away can leave the last page empty.
  const totalPages = data?.meta.totalPages;
  const isPastEnd = !isPlaceholderData && !!totalPages && page > totalPages;
  const { setPage } = state;
  useEffect(() => {
    if (isPastEnd) setPage(totalPages);
  }, [isPastEnd, totalPages, setPage]);

  return (
    <div className='flex flex-col gap-3'>
      <TableSearch
        className='sm:max-w-none'
        placeholder={t.branches.searchMembers}
        value={state.text}
        onChange={state.setText}
      />
      {error ? (
        <p role='alert' className='text-destructive text-sm'>
          {error.message}
        </p>
      ) : !data ? (
        <Spinner className='mx-auto' />
      ) : (
        <>
          {data.data.length === 0 ? (
            <p className='text-muted-foreground rounded-lg border p-6 text-center text-sm'>
              {empty}
            </p>
          ) : (
            <ul className='divide-y rounded-lg border'>{data.data.map(children)}</ul>
          )}
          <TablePagination
            label={t.branches.memberPages}
            totalItems={data.meta.total}
            page={page}
            totalPages={data.meta.totalPages}
            pageSize={limit}
            pageSizeOptions={PAGE_SIZES}
            onPageChange={state.setPage}
            onPageSizeChange={state.setLimit}
          />
        </>
      )}
    </div>
  );
}
