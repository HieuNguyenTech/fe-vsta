'use client';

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
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useDataTable } from '@/hooks/use-data-table';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { blogCategoryQueries, blogPostMutations, blogPostQueries } from '../api/queries';
import type { BlogPostStatus, BlogPostSummary } from '../api/types';

const ALL = 'all';

export function PostsTable() {
  const { locale, t } = useDashboardI18n();
  // Content is shown in the dashboard's language first.
  const other = locale === 'vi' ? 'en' : 'vi';
  const [params, setParams] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    status: parseAsStringEnum<BlogPostStatus>(['draft', 'published']),
    categoryId: parseAsString
  });
  const posts = useQuery(
    blogPostQueries.list({
      page: params.page,
      limit: params.perPage,
      status: params.status ?? undefined,
      categoryId: params.categoryId ?? undefined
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
                aria-label={interpolate(t.blog.selectPost, { name: row.original.title[locale] })}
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
                  {post.title[locale]}
                </Link>
                <span className='text-muted-foreground line-clamp-1 text-xs'>
                  {post.title[other]}
                </span>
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
            locale
          ] ?? '—'
      },
      {
        id: 'status',
        header: t.common.status,
        cell: ({ row }) => (
          <Badge variant={row.original.status === 'published' ? 'default' : 'secondary'}>
            {t.blog.status[row.original.status]}
          </Badge>
        )
      },
      {
        id: 'updatedAt',
        header: t.blog.updatedAt,
        cell: ({ row }) => new Date(row.original.updatedAt).toLocaleDateString(LOCALE_TAGS[locale])
      },
      {
        id: 'actions',
        header: () => <span className='sr-only'>{t.common.actions}</span>,
        cell: ({ row }) => <PostActions post={row.original} />
      }
    ],
    [categories.data, locale, other, t]
  );

  const { table } = useDataTable({
    data: posts.data?.data ?? [],
    columns,
    pageCount: posts.data?.meta.totalPages ?? -1,
    getRowId: (post) => post.id,
    shallow: true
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
      label: category.name[locale]
    }))
  ];

  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap gap-2'>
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
        <DataTableSkeleton columnCount={6} rowCount={10} filterCount={0} />
      ) : (
        <DataTable table={table} />
      )}
    </div>
  );
}

function FilterSelect({
  label,
  items,
  value,
  onChange
}: {
  label: string;
  items: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select items={items} value={value} onValueChange={(next) => onChange(next ?? ALL)}>
      <SelectTrigger aria-label={label} className='min-w-44'>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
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

  const change = (status: BlogPostStatus) =>
    statusMutation.mutate(
      {
        ids: posts.filter((post) => post.status !== status).map((post) => post.id),
        status
      },
      { onSuccess: ({ failed }) => onDone(failed.map((item) => item.id)) }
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
        onClick={() => change('published')}
      >
        <Icons.send className='mr-2 h-4 w-4' /> {t.blog.publish}
      </LoadingButton>
      <LoadingButton
        variant='outline'
        loading={pendingStatus === 'draft'}
        disabled={statusMutation.isPending || posts.every((post) => post.status === 'draft')}
        onClick={() => change('draft')}
      >
        <Icons.undo className='mr-2 h-4 w-4' /> {t.blog.unpublish}
      </LoadingButton>
      <Button variant='ghost' disabled={statusMutation.isPending} onClick={() => onDone([])}>
        {t.blog.clearSelection}
      </Button>
    </div>
  );
}

function PostActions({ post }: { post: BlogPostSummary }) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { locale, t } = useDashboardI18n();
  const title = post.title[locale];
  const statusMutation = useStatusMutation();
  const isPublished = post.status === 'published';
  const statusLabel = isPublished ? t.blog.unpublish : t.blog.publish;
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
    <div className='flex items-center justify-end gap-1'>
      <LoadingButton
        variant='outline'
        size='sm'
        // As wide for both labels, so the buttons line up down the column.
        className='min-w-32'
        aria-label={`${statusLabel}: ${title}`}
        loading={statusMutation.isPending}
        onClick={() =>
          statusMutation.mutate({ ids: [post.id], status: isPublished ? 'draft' : 'published' })
        }
      >
        {isPublished ? (
          <Icons.undo className='mr-1 h-4 w-4' />
        ) : (
          <Icons.send className='mr-1 h-4 w-4' />
        )}
        {statusLabel}
      </LoadingButton>
      <Link
        href={`/dashboard/blog/${post.id}`}
        aria-label={interpolate(t.common.editItem, { name: title })}
        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
      >
        <Icons.edit className='h-4 w-4' />
      </Link>
      <Button
        variant='ghost'
        size='icon'
        aria-label={interpolate(t.common.deleteItem, { name: title })}
        onClick={() => setDeleteOpen(true)}
      >
        <Icons.trash className='h-4 w-4' />
      </Button>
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
