'use client';

import { stickyActions } from '@/components/sticky-actions';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { ApprovalStatusBadge } from '@/features/approvals/components/approval-status-badge';
import { ResearchFormDialog } from '@/features/research/components/research-form-dialog';
import type { ResearchProject } from '@/features/research/api/types';
import { LOCALE_TAGS } from '@/i18n/config';
import { RequestSheet, type RequestAction } from '@/features/approvals/components/request-sheet';
import { VisibilityConfirm } from '@/features/approvals/components/visibility-confirm';
import { ContentLocaleTabs, pickText, useContentLocale } from '@/components/content-locale-tabs';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { getRecord, myContentMutations, myContentQueries, type ContentRecord } from '../api';
import { CONTENT_KINDS, type ContentKind } from '../kinds';
import { Input } from '@/components/ui/input';
import { ListPagination } from '@/features/events/components/list-pagination';
import { toSearchText } from '@/features/branches/components/branches-table';
import { GALLERY_PAGE_SIZES, paginate } from '@/features/gallery/pagination';
import { ContentCells, ContentHeads, ContentTitleCell } from './content-columns';

/** What the signed-in member writes. Once approved it can no longer be changed. */
export function MyContentList({ kind }: { kind: ContentKind }) {
  const { locale, t } = useDashboardI18n();
  const [contentLocale] = useContentLocale();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { pages } = CONTENT_KINDS[kind];
  // Research has no page of its own to read it on, so the list tells more.
  const isResearch = kind === 'research';
  const [editing, setEditing] = useState<ContentRecord | 'new' | null>(null);
  const [action, setAction] = useState<RequestAction | null>(null);
  const [toggling, setToggling] = useState<{ id: string; name: string; publish: boolean } | null>(
    null
  );
  const [removing, setRemoving] = useState<ContentRecord | null>(null);
  const { data, error } = useQuery(myContentQueries.list(kind));
  const requests = useQuery(myContentQueries.requests());
  // Posts and events can be many: they are searched and paged.
  const [params, setParams] = useQueryStates({
    search: parseAsString.withDefault(''),
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(GALLERY_PAGE_SIZES[0])
  });
  const refresh = () => queryClient.invalidateQueries();
  const onError = (failure: Error) => toast.error(failure.message);
  const visibility = useMutation({
    ...myContentMutations.setVisibility(kind),
    onSuccess: (_, { isPublished }) =>
      toast.success(isPublished ? t.approvals.shown : t.approvals.hidden),
    onError,
    onSettled: () => {
      setToggling(null);
      return refresh();
    }
  });
  const remove = useMutation({
    ...myContentMutations.delete(kind),
    onSuccess: () => toast.success(t.approvals.deleted),
    onError,
    onSettled: () => {
      setRemoving(null);
      return refresh();
    }
  });
  // Research is edited in a dialog, which needs the whole record.
  const open = useMutation({
    mutationFn: (id: string) => getRecord(kind, id),
    onSuccess: setEditing,
    onError
  });

  if (error) return <p role='alert'>{error.message}</p>;

  const listKind = kind === 'research' ? undefined : kind;
  const needle = listKind ? toSearchText(params.search) : '';
  const found = (data ?? []).filter(
    (record) => !needle || toSearchText(`${record.title.vi} ${record.title.en}`).includes(needle)
  );
  const paged = paginate(found, Math.max(params.page, 1), Math.max(params.perPage, 1));
  const records = listKind ? paged.items : found;

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap justify-between gap-2'>
        <div className='flex flex-1 flex-wrap gap-2'>
          {listKind && (
            <Input
              type='search'
              className='w-full sm:max-w-xs'
              aria-label={t.approvals.searchContent}
              placeholder={t.approvals.searchContent}
              value={params.search}
              onChange={(e) => void setParams({ search: e.target.value || null, page: 1 })}
            />
          )}
          <ContentLocaleTabs />
        </div>
        {pages ? (
          <Link href={`${pages}/new`} className={buttonVariants()}>
            <Icons.add className='mr-2 h-4 w-4' /> {t.approvals.create}
          </Link>
        ) : (
          <Button onClick={() => setEditing('new')}>
            <Icons.add className='mr-2 h-4 w-4' /> {t.approvals.create}
          </Button>
        )}
      </div>
      {!data || !requests.data ? (
        <Skeleton className='h-64 w-full' />
      ) : data.length === 0 ? (
        <p className='text-muted-foreground text-sm'>{t.approvals.emptyContent}</p>
      ) : (
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                {isResearch && <TableHead>{t.research.code}</TableHead>}
                <TableHead>{t.approvals.fields.title}</TableHead>
                {listKind && <ContentHeads kind={listKind} />}
                {isResearch && (
                  <>
                    <TableHead>{t.research.objective}</TableHead>
                    <TableHead>{t.research.field}</TableHead>
                    <TableHead>{t.research.leader}</TableHead>
                    <TableHead>{t.research.hostOrganization}</TableHead>
                    <TableHead>{t.approvals.period}</TableHead>
                    <TableHead>{t.research.status}</TableHead>
                  </>
                )}
                <TableHead>{t.approvals.approvalState}</TableHead>
                <TableHead>{t.approvals.publicState}</TableHead>
                <TableHead>{t.approvals.updatedAt}</TableHead>
                <TableHead className={stickyActions}>{t.common.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.length === 0 && (
                <TableRow>
                  <TableCell colSpan={12} className='text-muted-foreground h-24 text-center'>
                    {t.table.noResults}
                  </TableCell>
                </TableRow>
              )}
              {records.map((record) => {
                // Newest first: the first one found is the current state.
                const latest = requests.data.find(
                  (item) =>
                    item.type === CONTENT_KINDS[kind].approval && item.targetId === record.id
                );
                // Closed to changes, as the backend sees it.
                const approved = isResearch
                  ? record.approvalStatus === 'approved'
                  : record.status === 'published' || Boolean(record.approvedAt);
                const pending = !approved && latest?.status === 'pending';
                const rejected = !approved && latest?.status === 'rejected';
                // A post or an event the office took off the website was still approved.
                const status =
                  approved || latest?.status === 'approved'
                    ? 'approved'
                    : pending
                      ? 'pending'
                      : rejected
                        ? 'rejected'
                        : 'draft';
                // The list of research projects returns whole records.
                const project = isResearch ? (record as unknown as ResearchProject) : undefined;
                // Whether visitors see it, which is apart from how the review went.
                const isPublic = project
                  ? approved && project.isPublished
                  : record.status === 'published';
                return (
                  <TableRow key={record.id}>
                    {project && (
                      <TableCell className='whitespace-nowrap'>
                        {project.code || t.common.none}
                      </TableCell>
                    )}
                    {listKind ? (
                      <>
                        <ContentTitleCell
                          record={record}
                          href={`${pages}/${record.id}`}
                          contentLocale={contentLocale}
                        />
                        <ContentCells
                          kind={listKind}
                          record={record}
                          contentLocale={contentLocale}
                        />
                      </>
                    ) : (
                      <TableCell className='max-w-80 min-w-56 font-medium whitespace-normal'>
                        {pickText(record.title, contentLocale)}
                      </TableCell>
                    )}
                    {project && (
                      <TableCell className='min-w-56 max-w-80 whitespace-normal'>
                        <span
                          className='line-clamp-2'
                          title={pickText(project.objective, contentLocale)}
                        >
                          {pickText(project.objective, contentLocale) || t.common.none}
                        </span>
                      </TableCell>
                    )}
                    {project && (
                      <>
                        <TableCell className='max-w-48 whitespace-normal'>
                          {pickText(project.field, contentLocale) || t.common.none}
                        </TableCell>
                        <TableCell className='max-w-48 whitespace-normal'>
                          {project.leader || t.common.none}
                        </TableCell>
                        <TableCell className='max-w-56 whitespace-normal'>
                          {pickText(project.hostOrganization, contentLocale) || t.common.none}
                        </TableCell>
                        <TableCell className='tabular-nums'>
                          {[project.startYear, project.endYear].filter(Boolean).join(' – ') ||
                            t.common.none}
                        </TableCell>
                        <TableCell>{t.research.statuses[project.status]}</TableCell>
                      </>
                    )}
                    <TableCell className='max-w-64 whitespace-normal'>
                      <ApprovalStatusBadge status={status} />
                      {rejected && (
                        <p className='text-destructive mt-1 text-xs'>
                          {t.approvals.reason}: {latest?.reason}
                        </p>
                      )}
                      {approved && (
                        <p className='text-muted-foreground mt-1 text-xs'>{t.approvals.locked}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={isPublic ? 'default' : 'outline'}>
                        {isPublic ? t.research.publishedState : t.research.hiddenState}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {record.updatedAt
                        ? new Date(record.updatedAt).toLocaleDateString(LOCALE_TAGS[locale])
                        : t.common.none}
                    </TableCell>
                    <TableCell className={stickyActions}>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant='ghost'
                              size='icon'
                              aria-label={`${t.common.openMenu}: ${pickText(record.title, contentLocale)}`}
                            />
                          }
                        >
                          <Icons.ellipsis aria-hidden className='h-4 w-4' />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-48'>
                          <DropdownMenuGroup>
                            {project?.pdfUrl && (
                              <DropdownMenuItem
                                render={
                                  <a
                                    href={project.pdfUrl}
                                    target='_blank'
                                    rel='noreferrer'
                                    aria-label={t.approvals.viewPdf}
                                  />
                                }
                              >
                                <Icons.post aria-hidden className='mr-2 h-4 w-4' />
                                {t.approvals.viewPdf}
                              </DropdownMenuItem>
                            )}
                            {/* Only once approved: the content can no longer change. */}
                            {approved && (
                              <DropdownMenuItem
                                disabled={visibility.isPending}
                                onClick={() =>
                                  setToggling({
                                    id: record.id,
                                    name: pickText(record.title, contentLocale),
                                    publish: !isPublic
                                  })
                                }
                              >
                                {isPublic ? (
                                  <Icons.eyeOff aria-hidden className='mr-2 h-4 w-4' />
                                ) : (
                                  <Icons.eye aria-hidden className='mr-2 h-4 w-4' />
                                )}
                                {isPublic ? t.approvals.hide : t.approvals.show}
                              </DropdownMenuItem>
                            )}
                            {approved ? null : pending && latest ? (
                              <DropdownMenuItem
                                onClick={() =>
                                  setAction({
                                    kind: 'withdraw',
                                    id: latest.id,
                                    title: latest.title
                                  })
                                }
                              >
                                <Icons.close aria-hidden className='mr-2 h-4 w-4' />
                                {t.approvals.withdraw}
                              </DropdownMenuItem>
                            ) : (
                              <>
                                <DropdownMenuItem
                                  onClick={() =>
                                    setAction({
                                      kind: 'send',
                                      type: CONTENT_KINDS[kind].approval,
                                      targetId: record.id,
                                      title: pickText(record.title, contentLocale)
                                    })
                                  }
                                >
                                  <Icons.send aria-hidden className='mr-2 h-4 w-4' />
                                  {t.approvals.send}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  disabled={open.isPending}
                                  onClick={() =>
                                    pages
                                      ? router.push(`${pages}/${record.id}`)
                                      : open.mutate(record.id)
                                  }
                                >
                                  <Icons.edit aria-hidden className='mr-2 h-4 w-4' />
                                  {t.common.update}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  variant='destructive'
                                  onClick={() => setRemoving(record)}
                                >
                                  <Icons.trash aria-hidden className='mr-2 h-4 w-4' />
                                  {t.common.delete}
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuGroup>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {listKind && data && data.length > 0 && (
        <ListPagination
          label={t.approvals.contentPages}
          total={interpolate(t.approvals.totalContent, { count: found.length })}
          page={paged.page}
          totalPages={paged.totalPages}
          pageSize={params.perPage}
          pageSizeOptions={[...GALLERY_PAGE_SIZES]}
          onPageChange={(page) => void setParams({ page })}
          onPageSizeChange={(perPage) => void setParams({ perPage, page: 1 })}
        />
      )}
      {editing && (
        <ResearchFormDialog
          portal
          open
          project={editing === 'new' ? undefined : (editing as unknown as ResearchProject)}
          onOpenChange={(value) => !value && setEditing(null)}
        />
      )}
      {action && <RequestSheet action={action} onClose={() => setAction(null)} />}
      <VisibilityConfirm
        open={toggling !== null}
        publishing={toggling?.publish ?? false}
        name={toggling?.name ?? ''}
        loading={visibility.isPending}
        onClose={() => setToggling(null)}
        onConfirm={() =>
          toggling && visibility.mutate({ id: toggling.id, isPublished: toggling.publish })
        }
      />
      <AlertModal
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && remove.mutate(removing.id)}
        loading={remove.isPending}
        title={
          removing
            ? interpolate(t.common.confirmDelete, { name: pickText(removing.title, contentLocale) })
            : undefined
        }
      />
    </div>
  );
}
