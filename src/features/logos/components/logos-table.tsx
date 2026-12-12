'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useEffect, useState, type DragEvent } from 'react';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ListTable } from '@/components/data-table/list-table';
import { TableCell, TableRow } from '@/components/ui/table';
import { logoMutations, logoQueries } from '../api/queries';
import type { Logo, LogoKind } from '../api/types';
import { LogoFormSheet } from './logo-form-sheet';

export function LogosTable({ kind = 'carousel' }: { kind?: LogoKind }) {
  const { t } = useDashboardI18n();
  const logos = useQuery(logoQueries.list(kind));
  const [orderedLogos, setOrderedLogos] = useState<Logo[]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const reorderMutation = useMutation({
    ...logoMutations.reorder(),
    onSuccess: () => toast.success(t.logos.reordered),
    onError: (error) => {
      toast.error(error.message);
      void queryClient.invalidateQueries({ queryKey: logoQueries.all() });
    }
  });

  useEffect(() => {
    if (logos.data) setOrderedLogos([...logos.data].sort((a, b) => a.order - b.order));
  }, [logos.data]);

  if (logos.isPending) return <Skeleton className='h-64 w-full' />;
  if (logos.error) return <p role='alert'>{logos.error.message}</p>;

  return (
    <ListTable
      isEmpty={logos.data.length === 0}
      emptyText={t.logos.empty}
      columns={[
        { header: t.common.order, className: 'w-20' },
        { header: t.logos.image, className: 'w-40' },
        { header: kind === 'link' ? t.logos.linkTitle : t.logos.name },
        { header: t.logos.linkUrl },
        { header: t.common.actions, className: 'w-24 text-right' }
      ]}
    >
      {orderedLogos.map((logo, index) => (
        <LogoRow
          key={logo.id}
          logo={{ ...logo, order: index + 1 }}
          onDragStart={() => setDraggedId(logo.id)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={() => {
            if (!draggedId || draggedId === logo.id) return;
            const next = [...orderedLogos];
            const from = next.findIndex((item) => item.id === draggedId);
            const to = next.findIndex((item) => item.id === logo.id);
            const [moved] = next.splice(from, 1);
            next.splice(to, 0, moved);
            const normalized = next.map((item, itemIndex) => ({
              ...item,
              order: itemIndex
            }));
            setOrderedLogos(normalized);
            setDraggedId(null);
            queryClient.setQueryData(logoQueries.list(kind).queryKey, normalized);
            reorderMutation.mutate(normalized);
          }}
        />
      ))}
    </ListTable>
  );
}

function LogoRow({
  logo,
  onDragStart,
  onDragOver,
  onDrop
}: {
  logo: Logo;
  onDragStart: () => void;
  onDragOver: (event: DragEvent<HTMLTableRowElement>) => void;
  onDrop: () => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useDashboardI18n();

  const deleteMutation = useMutation({
    ...logoMutations.delete(),
    onSuccess: () => toast.success(t.logos.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return queryClient.invalidateQueries({ queryKey: logoQueries.all() });
    }
  });

  return (
    <TableRow draggable onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop}>
      <TableCell>
        <Button
          variant='ghost'
          size='icon'
          className='cursor-grab active:cursor-grabbing'
          aria-label={t.logos.dragToReorder}
        >
          <Icons.gripVertical className='text-muted-foreground h-4 w-4' />
        </Button>
        {logo.order}
      </TableCell>
      <TableCell>
        <Image
          src={logo.imageUrl}
          alt={logo.name}
          width={120}
          height={60}
          loading='lazy'
          className='bg-muted h-14 w-28 rounded-md object-contain p-1'
        />
      </TableCell>
      <TableCell className='font-medium'>{logo.name}</TableCell>
      <TableCell>
        {logo.linkUrl ? (
          <a
            href={logo.linkUrl}
            target='_blank'
            rel='noreferrer'
            className='text-muted-foreground text-xs break-all hover:underline'
          >
            {logo.linkUrl}
          </a>
        ) : (
          <span className='text-muted-foreground text-xs'>—</span>
        )}
      </TableCell>
      <TableCell className='text-right whitespace-nowrap'>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.logos.editLabel, { name: logo.name })}
          onClick={() => setEditOpen(true)}
        >
          <Icons.edit className='h-4 w-4' />
        </Button>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.logos.deleteLabel, { name: logo.name })}
          onClick={() => setDeleteOpen(true)}
        >
          <Icons.trash className='h-4 w-4' />
        </Button>
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && <LogoFormSheet logo={logo} open={editOpen} onOpenChange={setEditOpen} />}
        <AlertModal
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => deleteMutation.mutate(logo.id)}
          loading={deleteMutation.isPending}
          title={t.logos.confirmDelete}
          description={t.common.irreversible}
          confirmLabel={t.common.delete}
        />
      </TableCell>
    </TableRow>
  );
}
