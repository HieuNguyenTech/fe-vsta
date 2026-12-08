'use client';

import { VisibilityConfirm } from '@/features/approvals/components/visibility-confirm';
import { ContentLocaleTabs, pickText, useContentLocale } from '@/components/content-locale-tabs';
import { ALL, FilterSelect } from '@/components/filter-select';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { LOCALE_TAGS } from '@/i18n/config';
import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Subscribe, type ColumnDef } from '@tanstack/react-table';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import { toast } from 'sonner';
import { DataTable } from '@/components/data-table/data-table';
import { DataTableSkeleton } from '@/components/data-table/data-table-skeleton';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  RecordApprovalCell,
  useRecordDecision
} from '@/features/approvals/components/record-approval';
import { useDataTable } from '@/hooks/use-data-table';
import { useDebounce } from '@/hooks/use-debounce';
import { TableSearch } from '@/components/data-table/table-search';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { blogCategoryQueries, blogPostMutations, blogPostQueries } from '../api/queries';
import type { BlogPostStatus, BlogPostSummary } from '../api/types';
import { previewHref } from '@/features/preview/links';
import { ScheduleDialog } from '@/features/publishing/components/schedule-dialog';
import { ScheduleNote } from '@/features/publishing/components/schedule-note';

export function PostsTable() {
  const { locale, t } = useDashboardI18n();
  const [contentLocale] = useContentLocale();
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    status: parseAsStringEnum<BlogPostStatus>(['draft', 'published']),
    categoryId: parseAsString,
    search: parseAsString.withDefault('')
  });
  const search = useDebounce(params.search, 300).trim();
  const posts = useQuery(
    blogPostQueries.list({
      page: params.page,
      limit: params.perPage,
      status: params.status ?? undefined,
      categoryId: params.categoryId ?? undefined,
      search: search || undefined
    })
  );
  const categories = useQuery(blogCategoryQueries.list());

  const columns = useMemo<ColumnDef<DataTableFeatures, BlogPostSummary>[]>(
    () => [
      {
        id: 'select',
        size: 40,
        header: ({ table }) => (
          <Subscribe source={table.atoms.rowSelection}>
            {() => (
              <Checkbox
                aria-label={t.blog.selectAll}
                checked={table.getIsAllPageRowsSelected()}
                indeterminate={
                  !table.getIsAllPageRowsSelected() && table.getIsSomePageRowsSelected()
                }
                onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked)}
              />
            )}
          </Subscribe>
        ),
        cell: ({ row, table }) => (
          <Subscribe source={table.atoms.rowSelection}>
            {() => (
              <Checkbox
                aria-label={interpolate(t.blog.selectPost, {
                  name: pickText(row.original.title, contentLocale)
                })}
                checked={row.getIsSelected()}
                onCheckedChange={(checked) => row.toggleSelected(checked)}
              />
            )}
          </Subscribe>
        )
      },
      {
        id: 'title',
        header: t.blog.post,
        cell: ({ row: { original: post } }) => {
          const image = post.featuredImageUrl || post.coverImageUrl;
          return (
            <div className='flex min-w-72 items-center gap-3'>
              {image ? (
                <Image
                  src={image}
                  alt=''
                  width={96}
                  height={54}
                  unoptimized
                  className='bg-muted aspect-video w-24 shrink-0 rounded-md object-cover'
                />
              ) : (
                <span className='bg-muted flex aspect-video w-24 shrink-0 items-center justify-center rounded-md'>
                  <Icons.media className='text-muted-foreground size-5' />
                </span>
              )}
              <div className='flex flex-col whitespace-normal'>
                <Link
                  href={`/dashboard/blog/${post.id}`}
                  className='line-clamp-2 font-medium hover:underline'
                >
                  {pickText(post.title, contentLocale)}
                </Link>
              </div>
            </div>
          );
        }
      },
      {
        id: 'category',
        header: t.blog.category,
        cell: ({ row }) =>
          categories.data?.find((category) => category.id === row.original.categoryId)?.name[
            contentLocale
          ] ?? '—'
      },
      {
        id: 'description',
        header: t.approvals.recordFields.description,
        cell: ({ row: { original: post } }) => (
          <span
            className='line-clamp-2 min-w-56 max-w-80 whitespace-normal'
            title={pickText(post.description, contentLocale)}
          >
            {pickText(post.description, contentLocale) || t.common.none}
          </span>
        )
      },
      {
        id: 'approval',
        header: t.approvals.approvalState,
        cell: ({ row }) => <RecordApprovalCell record={row.original} />
      },
      {
        id: 'public',
        header: t.approvals.publicState,
        cell: ({ row }) => (
          <div>
            <Badge variant={row.original.status === 'published' ? 'default' : 'outline'}>
              {t.blog.status[row.original.status]}
            </Badge>
            <ScheduleNote schedule={row.original.schedule} />
          </div>
        )
      },
      {
        id: 'createdAt',
        header: t.events.createdAt,
        cell: ({ row }) => new Date(row.original.createdAt).toLocaleDateString(LOCALE_TAGS[locale])
      },
      {
        id: 'updatedAt',
        header: t.blog.updatedAt,
        cell: ({ row }) => new Date(row.original.updatedAt).toLocaleDateString(LOCALE_TAGS[locale])
      },
      {
        id: 'actions',
        size: 64,
        header: () => <span className='sr-only'>{t.common.actions}</span>,
        cell: ({ row }) => <PostActions post={row.original} />
      }
    ],
    [categories.data, contentLocale, locale, t]
  );

  const { table } = useDataTable({
    data: posts.data?.data ?? [],
    columns,
    pageCount: posts.data?.meta.totalPages ?? -1,
    getRowId: (post) => post.id,
    shallow: true,
    initialState: { columnPinning: { start: [], end: ['actions'] } }
  });

  // A bulk action must only touch posts that are on screen.
  useEffect(() => {
    table.resetRowSelection(true);
  }, [table, params.page, params.perPage, params.status, params.categoryId]);

  // Removing the only post of the last page would otherwise leave an empty page behind.
  const totalPages = posts.data?.meta.totalPages;
  const isPastEnd = !posts.isPlaceholderData && !!totalPages && params.page > totalPages;
  useEffect(() => {
    if (isPastEnd) void setParams({ page: totalPages });
  }, [isPastEnd, totalPages, setParams]);

  const statusItems = [
    { value: ALL, label: t.blog.allStatuses },
    ...Object.entries(t.blog.status).map(([value, label]) => ({ value, label }))
  ];
  const categoryItems = [
    { value: ALL, label: t.blog.allCategories },
    ...(categories.data ?? []).map((category) => ({
      value: category.id,
      label: category.name[contentLocale]
    }))
  ];

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap gap-2'>
        <TableSearch
          placeholder={t.table.search}
          value={params.search}
          onChange={(value) => void setParams({ search: value || null, page: 1 })}
        />
        <ContentLocaleTabs />
        <FilterSelect
          label={t.blog.filterByStatus}
          items={statusItems}
          value={params.status ?? ALL}
          onChange={(value) =>
            void setParams({ status: value === ALL ? null : (value as BlogPostStatus), page: 1 })
          }
        />
        <FilterSelect
          label={t.blog.filterByCategory}
          items={categoryItems}
          value={params.categoryId ?? ALL}
          onChange={(value) =>
            void setParams({ categoryId: value === ALL ? null : value, page: 1 })
          }
        />
        <table.Subscribe selector={(state) => state.rowSelection}>
          {(selection) => {
            const selected = (posts.data?.data ?? []).filter((post) => selection[post.id]);
            return selected.length > 0 ? (
              <BulkActions
                posts={selected}
                // The posts that could not be changed stay selected, ready to try again.
                onDone={(failed) =>
                  table.setRowSelection(Object.fromEntries(failed.map((id) => [id, true])))
                }
              />
            ) : null;
          }}
        </table.Subscribe>
      </div>
      {posts.error ? (
        <p role='alert'>{posts.error.message}</p>
      ) : !posts.data ? (
        <DataTableSkeleton columnCount={8} rowCount={10} filterCount={0} />
      ) : (
        // Its rows are memoized: another language needs them drawn again.
        <DataTable key={contentLocale} table={table} totalItems={posts.data?.meta.total} />
      )}
    </div>
  );
}

/** Publishes or unpublishes posts, and reports how it went. */
function useStatusMutation() {
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();

  return useMutation({
    ...blogPostMutations.setStatus(),
    onSuccess: ({ updated, failed }, { status }) => {
      if (updated > 0) {
        const message = status === 'published' ? t.blog.publishedCount : t.blog.unpublishedCount;
        toast.success(interpolate(message, { count: updated }));
      }
      if (failed.length > 0) {
        toast.error(
          interpolate(t.blog.statusFailed, { count: failed.length, error: failed[0].message })
        );
      }
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: blogPostQueries.all() })
  });
}

function BulkActions({
  posts,
  onDone
}: {
  posts: BlogPostSummary[];
  onDone: (failedIds: string[]) => void;
}) {
  const { t } = useDashboardI18n();
  const statusMutation = useStatusMutation();
  const [asked, setAsked] = useState<BlogPostStatus | null>(null);

  const change = (status: BlogPostStatus) =>
    statusMutation.mutate(
      {
        ids: posts.filter((post) => post.status !== status).map((post) => post.id),
        status
      },
      {
        onSuccess: ({ failed }) => onDone(failed.map((item) => item.id)),
        onSettled: () => setAsked(null)
      }
    );
  const pendingStatus = statusMutation.isPending ? statusMutation.variables.status : undefined;

  return (
    <div className='ml-auto flex flex-wrap items-center gap-2'>
      <span role='status' className='text-muted-foreground text-sm'>
        {interpolate(t.blog.selectedCount, { count: posts.length })}
      </span>
      <LoadingButton
        loading={pendingStatus === 'published'}
        disabled={statusMutation.isPending || posts.every((post) => post.status === 'published')}
        onClick={() => setAsked('published')}
      >
        <Icons.send className='mr-2 h-4 w-4' /> {t.blog.publish}
      </LoadingButton>
      <LoadingButton
        variant='outline'
        loading={pendingStatus === 'draft'}
        disabled={statusMutation.isPending || posts.every((post) => post.status === 'draft')}
        onClick={() => setAsked('draft')}
      >
        <Icons.undo className='mr-2 h-4 w-4' /> {t.blog.unpublish}
      </LoadingButton>
      <Button variant='ghost' disabled={statusMutation.isPending} onClick={() => onDone([])}>
        {t.blog.clearSelection}
      </Button>
      <VisibilityConfirm
        open={asked !== null}
        publishing={asked === 'published'}
        name={interpolate(t.blog.selectedCount, { count: posts.length })}
        loading={statusMutation.isPending}
        onClose={() => setAsked(null)}
        onConfirm={() => asked && change(asked)}
      />
    </div>
  );
}

function PostActions({ post }: { post: BlogPostSummary }) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const [contentLocale] = useContentLocale();
  const title = pickText(post.title, contentLocale);
  const statusMutation = useStatusMutation();
  const isPublished = post.status === 'published';
  const statusLabel = isPublished ? t.blog.unpublish : t.blog.publish;
  const decision = useRecordDecision(post);
  const [toggleOpen, setToggleOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const deleteMutation = useMutation({
    ...blogPostMutations.delete(),
    onSuccess: () => toast.success(t.blog.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({ queryKey: blogPostQueries.all() });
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
          <Icons.ellipsis aria-hidden className='h-4 w-4' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-52'>
          <DropdownMenuGroup>
            {decision.items}
            <DropdownMenuItem
              disabled={statusMutation.isPending}
              onClick={() => setToggleOpen(true)}
            >
              {isPublished ? (
                <Icons.eyeOff aria-hidden className='mr-2 h-4 w-4' />
              ) : (
                <Icons.eye aria-hidden className='mr-2 h-4 w-4' />
              )}
              {statusLabel}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setScheduleOpen(true)}>
              <Icons.clock aria-hidden className='mr-2 h-4 w-4' />
              {t.publishing.schedule}
            </DropdownMenuItem>
            <DropdownMenuItem
              render={
                <a
                  href={previewHref('blog', post.id, contentLocale)}
                  target='_blank'
                  rel='noreferrer'
                  aria-label={`${t.approvals.preview}: ${title}`}
                />
              }
            >
              <Icons.externalLink aria-hidden className='mr-2 h-4 w-4' />
              {t.approvals.preview}
            </DropdownMenuItem>
            <DropdownMenuItem
              render={
                <Link
                  href={`/dashboard/blog/${post.id}`}
                  aria-label={interpolate(t.common.editItem, { name: title })}
                />
              }
            >
              <Icons.edit aria-hidden className='mr-2 h-4 w-4' />
              {t.common.update}
            </DropdownMenuItem>
            <DropdownMenuItem variant='destructive' onClick={() => setDeleteOpen(true)}>
              <Icons.trash aria-hidden className='mr-2 h-4 w-4' />
              {t.common.delete}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {decision.dialog}
      {scheduleOpen && (
        <ScheduleDialog
          open
          onOpenChange={setScheduleOpen}
          type='blog'
          targetId={post.id}
          name={title}
          schedule={post.schedule}
        />
      )}
      <VisibilityConfirm
        open={toggleOpen}
        publishing={!isPublished}
        name={title}
        loading={statusMutation.isPending}
        onClose={() => setToggleOpen(false)}
        onConfirm={() =>
          statusMutation.mutate(
            { ids: [post.id], status: isPublished ? 'draft' : 'published' },
            { onSettled: () => setToggleOpen(false) }
          )
        }
      />
      <AlertModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteMutation.mutate(post.id)}
        loading={deleteMutation.isPending}
        title={interpolate(t.common.confirmDelete, { name: title })}
        description={t.common.irreversible}
        confirmLabel={t.common.delete}
      />
    </div>
  );
}
