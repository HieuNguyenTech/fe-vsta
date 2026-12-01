'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState, type DragEvent } from 'react';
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
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { LOCALES } from '@/i18n/config';
import { cn } from '@/lib/utils';
import { introductionMutations, introductionQueries } from '../api/queries';
import type { IntroductionCategory, LocalizedText } from '../api/types';
import { CategoryFormDialog } from './category-form-dialog';

export function CategoriesTable() {
  const introduction = useQuery(introductionQueries.detail());
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { t } = useDashboardI18n();

  const reorderMutation = useMutation({
    ...introductionMutations.reorder(),
    onSuccess: () => toast.success(t.introduction.reordered),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: introductionQueries.all() })
  });

  if (introduction.isPending) return <Skeleton className='h-64 w-full' />;
  if (introduction.error) return <p role='alert'>{introduction.error.message}</p>;

  const { slug } = introduction.data;
  // The new order shows at once, while it is being saved.
  const categories = reorderMutation.isPending
    ? reorderMutation.variables
    : introduction.data.categories;
  const canReorder = can(PERMISSIONS.associationManage) && categories.length > 1;

  function move(id: string, to: number) {
    const from = categories.findIndex((category) => category.id === id);
    if (reorderMutation.isPending || from < 0 || from === to || !categories[to]) return;
    const next = [...categories];
    next.splice(to, 0, ...next.splice(from, 1));
    reorderMutation.mutate(next);
  }

  function endDrag() {
    setDraggedId(null);
    setOverId(null);
  }

  return (
    <div className='overflow-x-auto rounded-lg border'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className='w-20'>{t.common.order}</TableHead>
            <TableHead>{t.categories.name}</TableHead>
            <TableHead>{t.common.description}</TableHead>
            <TableHead>{t.common.slug}</TableHead>
            <TableHead className='w-24 text-right'>{t.common.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className='text-muted-foreground h-24 text-center'>
                {t.categories.empty}
              </TableCell>
            </TableRow>
          )}
          {categories.map((category, index) => (
            <CategoryRow
              key={category.id}
              category={category}
              position={reorderMutation.isPending ? index + 1 : category.order + 1}
              parentSlug={slug}
              canReorder={canReorder}
              isSaving={reorderMutation.isPending}
              isDragged={draggedId === category.id}
              isDropTarget={overId === category.id && draggedId !== category.id}
              onDragStart={() => setDraggedId(category.id)}
              onDragOver={(event) => {
                // Anything else being dragged, such as text in the editor, is left alone.
                if (!draggedId) return;
                event.preventDefault();
                setOverId(category.id);
              }}
              onDrop={(event) => {
                if (!draggedId) return;
                event.preventDefault();
                move(draggedId, index);
                endDrag();
              }}
              onDragEnd={endDrag}
              onStep={(step) => move(category.id, index + step)}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

interface CategoryRowProps {
  category: IntroductionCategory;
  position: number;
  parentSlug: LocalizedText;
  canReorder: boolean;
  isSaving: boolean;
  isDragged: boolean;
  isDropTarget: boolean;
  onDragStart: () => void;
  onDragOver: (event: DragEvent<HTMLTableRowElement>) => void;
  onDrop: (event: DragEvent<HTMLTableRowElement>) => void;
  onDragEnd: () => void;
  /** Moves the row one place up (-1) or down (1). */
  onStep: (step: -1 | 1) => void;
}

function CategoryRow({
  category,
  position,
  parentSlug,
  canReorder,
  isSaving,
  isDragged,
  isDropTarget,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onStep
}: CategoryRowProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { locale, t } = useDashboardI18n();
  // Content is shown in the dashboard's language first.
  const other = locale === 'vi' ? 'en' : 'vi';
  const name = category.name[locale];

  const deleteMutation = useMutation({
    ...introductionMutations.delete(),
    onSuccess: () => toast.success(t.categories.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({
        queryKey: introductionQueries.all()
      });
    }
  });

  return (
    <TableRow
      className={cn(isDragged && 'opacity-50', isDropTarget && 'bg-accent')}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <TableCell>
        <div className='flex items-center gap-1'>
          {canReorder && (
            // Only the handle starts a drag, so text in the row and its dialogs stays selectable.
            <Button
              variant='ghost'
              size='icon'
              className={cn('cursor-grab active:cursor-grabbing', isSaving && 'cursor-wait')}
              aria-label={interpolate(t.introduction.reorderLabel, { name })}
              aria-disabled={isSaving}
              draggable={!isSaving}
              onDragStart={(event) => {
                const row = event.currentTarget.closest('tr');
                event.dataTransfer.effectAllowed = 'move';
                // Firefox does not start a drag without data.
                event.dataTransfer.setData('text/plain', category.id);
                if (row) event.dataTransfer.setDragImage(row, 16, row.offsetHeight / 2);
                onDragStart();
              }}
              onDragEnd={onDragEnd}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                event.preventDefault();
                onStep(event.key === 'ArrowUp' ? -1 : 1);
              }}
            >
              <Icons.gripVertical className='text-muted-foreground h-4 w-4' />
            </Button>
          )}
          {position}
        </div>
      </TableCell>
      <TableCell>
        <div className='flex flex-col'>
          <span className='font-medium'>{name}</span>
          <span className='text-muted-foreground text-xs'>{category.name[other]}</span>
        </div>
      </TableCell>
      <TableCell className='max-w-80 min-w-56 whitespace-normal'>
        {category.description?.vi || category.description?.en ? (
          <div className='flex flex-col gap-1 break-words'>
            {/* The full text shows on hover; the row stays short. */}
            <p className='line-clamp-2' title={category.description?.[locale]}>
              {category.description?.[locale]}
            </p>
            <p
              className='text-muted-foreground line-clamp-2 text-xs'
              title={category.description?.[other]}
            >
              {category.description?.[other]}
            </p>
          </div>
        ) : (
          <span className='text-muted-foreground text-xs'>{t.introduction.noDescription}</span>
        )}
      </TableCell>
      <TableCell>
        <div className='text-muted-foreground flex flex-col text-xs'>
          {LOCALES.map((locale) => (
            <span key={locale}>
              /{locale}/{parentSlug[locale]}/{category.slug[locale]}
            </span>
          ))}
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
          description={t.common.irreversible}
          confirmLabel={t.common.delete}
        />
      </TableCell>
    </TableRow>
  );
}
