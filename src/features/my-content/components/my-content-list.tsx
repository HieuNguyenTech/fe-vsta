'use client';

import { stickyActions } from '@/components/sticky-actions';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { TableSearch } from '@/components/data-table/table-search';
import { TableCell, TableRow } from '@/components/ui/table';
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
import { previewHref } from '@/features/preview/links';
import { useClampPage, useListParams } from '@/hooks/use-list-params';
import { ContentCells, contentColumns, ContentTitleCell } from './content-columns';
import { ScheduleDialog } from '@/features/publishing/components/schedule-dialog';
import { ScheduleNote } from '@/features/publishing/components/schedule-note';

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
  const [toggling, setToggling] = useState<{
    id: string;
    name: string;
    publish: boolean;
  } | null>(null);
  const [removing, setRemoving] = useState<ContentRecord | null>(null);
  const [scheduling, setScheduling] = useState<ContentRecord | null>(null);
  const list = useListParams();
  const content = useQuery(myContentQueries.page(kind, list.query));
  const { data, error } = content;
  const requests = useQuery(myContentQueries.requests());
  useClampPage(list.query.page, data?.meta.totalPages, content.isPlaceholderData, list.setPage);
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
  const records = data?.data ?? [];

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap justify-between gap-2'>
        <div className='flex flex-1 flex-wrap gap-2'>
          <TableSearch
            placeholder={t.approvals.searchContent}
            value={list.searchText}
            onChange={list.setSearch}
          />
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
      <ListTable
        isLoading={!data || !requests.data}
        isEmpty={records.length === 0}
        emptyText={list.query.search ? t.table.noResults : t.approvals.emptyContent}
        columns={[
          isResearch && { header: t.research.code },
          { header: t.approvals.fields.title },
          ...(listKind ? contentColumns(listKind, t) : []),
          ...(isResearch
            ? [
                { header: t.research.objective },
                { header: t.research.field },
                { header: t.research.leader },
                { header: t.research.hostOrganization },
                { header: t.approvals.period },
                { header: t.research.status }
              ]
            : []),
          { header: t.approvals.approvalState },
          { header: t.approvals.publicState },
          { header: t.approvals.updatedAt },
          { header: t.common.actions, className: stickyActions }
        ]}
        pagination={
          <TablePagination {...list.pagination(data?.meta)} label={t.approvals.contentPages} />
        }
      >
        {records.map((record) => {
          // Newest first: the first one found is the current state.
          const latest = (requests.data ?? []).find(
            (item) => item.type === CONTENT_KINDS[kind].approval && item.targetId === record.id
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
                <TableCell className='whitespace-nowrap'>{project.code || t.common.none}</TableCell>
              )}
              {listKind ? (
                <>
                  <ContentTitleCell
                    record={record}
                    // A waiting or approved record is closed to changes.
                    href={approved || pending ? undefined : `${pages}/${record.id}`}
                    contentLocale={contentLocale}
                  />
                  <ContentCells kind={listKind} record={record} contentLocale={contentLocale} />
                </>
              ) : (
                <TableCell className='max-w-80 min-w-56 font-medium whitespace-normal'>
                  {pickText(record.title, contentLocale)}
                </TableCell>
              )}
              {project && (
                <TableCell className='min-w-56 max-w-80 whitespace-normal'>
                  <span className='line-clamp-2' title={pickText(project.objective, contentLocale)}>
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
                {listKind && <ScheduleNote schedule={record.schedule} />}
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
                      <DropdownMenuItem
                        render={
                          <a
                            href={previewHref(kind, record.id, contentLocale)}
                            target='_blank'
                            rel='noreferrer'
                            aria-label={`${t.approvals.preview}: ${pickText(record.title, contentLocale)}`}
                          />
                        }
                      >
                        <Icons.externalLink aria-hidden className='mr-2 h-4 w-4' />
                        {t.approvals.preview}
                      </DropdownMenuItem>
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
                      {/* Scheduling, too, waits for the approval. */}
                      {listKind && (
                        <DropdownMenuItem
                          disabled={!approved}
                          title={approved ? undefined : t.publishing.memberHint}
                          onClick={() => setScheduling(record)}
                        >
                          <Icons.clock aria-hidden className='mr-2 h-4 w-4' />
                          {t.publishing.schedule}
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
                              pages ? router.push(`${pages}/${record.id}`) : open.mutate(record.id)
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
      </ListTable>
      {editing && (
        <ResearchFormDialog
          portal
          open
          project={editing === 'new' ? undefined : (editing as unknown as ResearchProject)}
          onOpenChange={(value) => !value && setEditing(null)}
        />
      )}
      {action && <RequestSheet action={action} onClose={() => setAction(null)} />}
      {scheduling && listKind && (
        <ScheduleDialog
          open
          portal
          onOpenChange={(value) => !value && setScheduling(null)}
          type={listKind}
          targetId={scheduling.id}
          name={pickText(scheduling.title, contentLocale)}
          schedule={scheduling.schedule}
        />
      )}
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
            ? interpolate(t.common.confirmDelete, {
                name: pickText(removing.title, contentLocale)
              })
            : undefined
        }
      />
    </div>
  );
}
