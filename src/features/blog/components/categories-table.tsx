'use client';

import { ContentLocaleTabs, pickText, useContentLocale } from '@/components/content-locale-tabs';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { TableSearch } from '@/components/data-table/table-search';
import { useClampPage, useListParams } from '@/hooks/use-list-params';
import { TableCell, TableRow } from '@/components/ui/table';
import { localePath } from '@/i18n/routes';
import { blogCategoryMutations, blogCategoryQueries } from '../api/queries';
import type { BlogCategory } from '../api/types';
import { CategoryFormDialog } from './category-form-dialog';

export function CategoriesTable() {
  const { t } = useDashboardI18n();
  const list = useListParams();
  const categories = useQuery(blogCategoryQueries.page(list.query));
  const items = categories.data?.data ?? [];
  useClampPage(
    list.query.page,
    categories.data?.meta.totalPages,
    categories.isPlaceholderData,
    list.setPage
  );

  return (
    <ListTable
      toolbar={
        <>
          <TableSearch
            placeholder={t.table.search}
            value={list.searchText}
            onChange={list.setSearch}
          />
          <ContentLocaleTabs />
        </>
      }
      isLoading={categories.isPending}
      error={categories.error}
      isEmpty={items.length === 0}
      emptyText={list.query.search ? t.table.noResults : t.categories.empty}
      pagination={<TablePagination {...list.pagination(categories.data?.meta)} />}
      columns={[
        { header: t.common.order, className: 'w-20' },
        { header: t.categories.name },
        { header: t.common.slug },
        { header: t.common.actions, className: 'w-24 text-right' }
      ]}
    >
      {items.map((category) => (
        <CategoryRow key={category.id} category={category} />
      ))}
    </ListTable>
  );
}

function CategoryRow({ category }: { category: BlogCategory }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();
  const [contentLocale] = useContentLocale();
  const name = pickText(category.name, contentLocale);
  const deleteMutation = useMutation({
    ...blogCategoryMutations.delete(),
    onSuccess: () => toast.success(t.categories.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({
        queryKey: blogCategoryQueries.all()
      });
    }
  });

  return (
    <TableRow>
      <TableCell>{category.order + 1}</TableCell>
      <TableCell>
        <div className='flex flex-col'>
          <span className='font-medium'>{name}</span>
        </div>
      </TableCell>
      <TableCell>
        <div className='text-muted-foreground flex flex-col text-xs'>
          {[contentLocale].map((locale) => {
            const path = `${localePath(locale, 'news')}/${category.slug[locale]}`;
            return (
              <a
                key={locale}
                href={path}
                target='_blank'
                rel='noreferrer'
                className='hover:text-foreground w-fit hover:underline'
              >
                {path}
              </a>
            );
          })}
        </div>
      </TableCell>
      <TableCell className='text-right whitespace-nowrap'>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.common.editItem, { name })}
          onClick={() => setEditOpen(true)}
        >
          <Icons.edit className='h-4 w-4' />
        </Button>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.common.deleteItem, { name })}
          onClick={() => setDeleteOpen(true)}
        >
          <Icons.trash className='h-4 w-4' />
        </Button>
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && (
          <CategoryFormDialog category={category} open={editOpen} onOpenChange={setEditOpen} />
        )}
        <AlertModal
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => deleteMutation.mutate(category.id)}
          loading={deleteMutation.isPending}
          title={interpolate(t.common.confirmDelete, { name })}
          description={t.blog.categoryDeleteHint}
          confirmLabel={t.common.delete}
        />
      </TableCell>
    </TableRow>
  );
}
