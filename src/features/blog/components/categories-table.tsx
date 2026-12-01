'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { LOCALES } from '@/i18n/config';
import { localePath } from '@/i18n/routes';
import { blogCategoryMutations, blogCategoryQueries } from '../api/queries';
import type { BlogCategory } from '../api/types';
import { CategoryFormDialog } from './category-form-dialog';

export function CategoriesTable() {
  const { t } = useDashboardI18n();
  const categories = useQuery(blogCategoryQueries.list());

  if (categories.isPending) return <Skeleton className='h-64 w-full' />;
  if (categories.error) return <p role='alert'>{categories.error.message}</p>;

  return (
    <div className='overflow-x-auto rounded-lg border'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className='w-20'>{t.common.order}</TableHead>
            <TableHead>{t.categories.name}</TableHead>
            <TableHead>{t.common.slug}</TableHead>
            <TableHead className='w-24 text-right'>{t.common.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.data.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className='text-muted-foreground h-24 text-center'>
                {t.categories.empty}
              </TableCell>
            </TableRow>
          )}
          {categories.data.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function CategoryRow({ category }: { category: BlogCategory }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { locale, t } = useDashboardI18n();
  // Content is shown in the dashboard's language first.
  const other = locale === 'vi' ? 'en' : 'vi';
  const name = category.name[locale];
  const deleteMutation = useMutation({
    ...blogCategoryMutations.delete(),
    onSuccess: () => toast.success(t.categories.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({ queryKey: blogCategoryQueries.all() });
    }
  });

  return (
    <TableRow>
      <TableCell>{category.order + 1}</TableCell>
      <TableCell>
        <div className='flex flex-col'>
          <span className='font-medium'>{name}</span>
          <span className='text-muted-foreground text-xs'>{category.name[other]}</span>
        </div>
      </TableCell>
      <TableCell>
        <div className='text-muted-foreground flex flex-col text-xs'>
          {LOCALES.map((locale) => {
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
