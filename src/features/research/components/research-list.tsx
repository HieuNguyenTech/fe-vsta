'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Pager } from '@/components/pager/pager';
import { Badge } from '@/components/ui/badge';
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
import { GALLERY_PAGE_SIZES, paginate } from '@/features/gallery/pagination';
import { researchMutations, researchQueries } from '../api/queries';
import type { ResearchProject } from '../api/types';
import { ResearchFormDialog } from './research-form-dialog';
import { ResearchReviewDialog } from './research-review-dialog';

export function ResearchList() {
  const { t } = useDashboardI18n();
  const projects = useQuery(researchQueries.list());
  const [requestedPage, setRequestedPage] = useState(1);
  const [limit, setLimit] = useState<number>(GALLERY_PAGE_SIZES[0]);

  if (projects.isPending) return <Skeleton className='h-64 w-full' />;
  if (projects.error) return <p role='alert'>{projects.error.message}</p>;
  if (projects.data.length === 0) {
    return (
      <p className='text-muted-foreground rounded-lg border p-8 text-center text-sm'>
        {t.research.empty}
      </p>
    );
  }

  // Deleting the last row of the last page moves back to the new last page.
  const { page, items } = paginate(projects.data, requestedPage, limit);

  return (
    <div>
      <div className='overflow-x-auto rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.research.name}</TableHead>
              <TableHead>{t.research.code}</TableHead>
              <TableHead>{t.research.status}</TableHead>
              <TableHead>{t.research.approval}</TableHead>
              <TableHead>{t.research.isPublished}</TableHead>
              <TableHead className='w-32 text-right'>{t.common.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((project) => (
              <ResearchRow key={project.id} project={project} />
            ))}
          </TableBody>
        </Table>
      </div>
      <Pager
        page={page}
        limit={limit}
        total={projects.data.length}
        count={items.length}
        sizes={GALLERY_PAGE_SIZES}
        onPageChange={setRequestedPage}
        onSizeChange={(size) => {
          setLimit(size);
          setRequestedPage(1);
        }}
        labels={{
          pagination: t.gallery.pagination,
          pageSize: t.gallery.pageSize,
          perPage: t.gallery.perPage,
          range: t.research.range,
          previous: t.gallery.previousPage,
          next: t.gallery.nextPage,
          pageOf: t.gallery.pageOf
        }}
      />
    </div>
  );
}

const APPROVAL_VARIANT = {
  approved: 'default',
  pending: 'secondary',
  rejected: 'destructive'
} as const;

function ResearchRow({ project }: { project: ResearchProject }) {
  const [editOpen, setEditOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { t } = useDashboardI18n();
  const canApprove = can(PERMISSIONS.researchApprove);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: researchQueries.all() });
  const deleteMutation = useMutation({
    ...researchMutations.delete(),
    onSuccess: () => toast.success(t.research.deleted),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setDeleteOpen(false);
      return invalidate();
    }
  });

  return (
    <TableRow>
      <TableCell className='font-medium'>
        {project.title.vi}
        <span className='text-muted-foreground block text-xs font-normal'>
          {[project.leader, project.hostOrganization.vi].filter(Boolean).join(' · ')}
        </span>
        {project.approvalStatus === 'rejected' && project.approvalNote && (
          <span className='text-destructive block text-xs font-normal'>{project.approvalNote}</span>
        )}
      </TableCell>
      <TableCell>{project.code || '—'}</TableCell>
      <TableCell>
        <Badge variant='secondary'>{t.research.statuses[project.status]}</Badge>
      </TableCell>
      <TableCell>
        <Badge variant={APPROVAL_VARIANT[project.approvalStatus]}>
          {t.research.approvals[project.approvalStatus]}
        </Badge>
      </TableCell>
      <TableCell>
        <Badge variant={project.isPublished ? 'default' : 'outline'}>
          {project.isPublished ? t.research.publishedState : t.research.hiddenState}
        </Badge>
      </TableCell>
      <TableCell className='text-right whitespace-nowrap'>
        {canApprove && (
          <Button
            variant='ghost'
            size='icon'
            aria-label={interpolate(t.research.reviewLabel, {
              name: project.title.vi
            })}
            onClick={() => setReviewOpen(true)}
          >
            <Icons.check className='h-4 w-4' />
          </Button>
        )}
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.research.editLabel, {
            name: project.title.vi
          })}
          onClick={() => setEditOpen(true)}
        >
          <Icons.edit className='h-4 w-4' />
        </Button>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.research.deleteLabel, {
            name: project.title.vi
          })}
          onClick={() => setDeleteOpen(true)}
        >
          <Icons.trash className='h-4 w-4' />
        </Button>
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && (
          <ResearchFormDialog project={project} open={editOpen} onOpenChange={setEditOpen} />
        )}
        {reviewOpen && (
          <ResearchReviewDialog project={project} open={reviewOpen} onOpenChange={setReviewOpen} />
        )}
        <AlertModal
          isOpen={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onConfirm={() => deleteMutation.mutate(project.id)}
          loading={deleteMutation.isPending}
          title={t.research.confirmDelete}
          description={t.common.irreversible}
          confirmLabel={t.common.delete}
        />
      </TableCell>
    </TableRow>
  );
}
