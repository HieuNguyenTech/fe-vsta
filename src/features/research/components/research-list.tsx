'use client';

import { stickyActions } from '@/components/sticky-actions';
import { LOCALE_TAGS } from '@/i18n/config';
import { VisibilityConfirm } from '@/features/approvals/components/visibility-confirm';
import { ContentLocaleTabs, pickText, useContentLocale } from '@/components/content-locale-tabs';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { AlertModal } from '@/components/modal/alert-modal';
import { Pager } from '@/components/pager/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
    <div className='flex flex-col gap-3'>
      <ContentLocaleTabs />
      <div className='overflow-x-auto rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.research.code}</TableHead>
              <TableHead>{t.research.name}</TableHead>
              <TableHead>{t.research.objective}</TableHead>
              <TableHead>{t.research.field}</TableHead>
              <TableHead>{t.research.leader}</TableHead>
              <TableHead>{t.research.hostOrganization}</TableHead>
              <TableHead>{t.approvals.period}</TableHead>
              <TableHead>{t.research.status}</TableHead>
              <TableHead>{t.approvals.approvalState}</TableHead>
              <TableHead>{t.approvals.publicState}</TableHead>
              <TableHead>{t.approvals.updatedAt}</TableHead>
              <TableHead className={stickyActions}>{t.common.actions}</TableHead>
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
  const [toggleOpen, setToggleOpen] = useState(false);
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const { locale, t } = useDashboardI18n();
  const canApprove = can(PERMISSIONS.researchApprove);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: researchQueries.all() });
  const approved = project.approvalStatus === 'approved';
  // Visitors see a project only when it is approved and switched on.
  const isPublic = approved && project.isPublished;
  const [contentLocale] = useContentLocale();
  const title = pickText(project.title, contentLocale);
  const objective = pickText(project.objective, contentLocale);

  const visibility = useMutation({
    ...researchMutations.update(),
    onSuccess: () => toast.success(isPublic ? t.approvals.hidden : t.approvals.shown),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setToggleOpen(false);
      return invalidate();
    }
  });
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
      <TableCell className='whitespace-nowrap'>{project.code || t.common.none}</TableCell>
      <TableCell className='min-w-56 max-w-80 font-medium whitespace-normal'>{title}</TableCell>
      <TableCell className='min-w-56 max-w-80 whitespace-normal'>
        <span className='line-clamp-2' title={objective}>
          {objective || t.common.none}
        </span>
      </TableCell>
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
        {[project.startYear, project.endYear].filter(Boolean).join(' – ') || t.common.none}
      </TableCell>
      <TableCell>{t.research.statuses[project.status]}</TableCell>
      <TableCell className='max-w-64 whitespace-normal'>
        <Badge variant={APPROVAL_VARIANT[project.approvalStatus]}>
          {t.research.approvals[project.approvalStatus]}
        </Badge>
        {project.approvalStatus === 'rejected' && project.approvalNote && (
          <p className='text-destructive mt-1 text-xs'>{project.approvalNote}</p>
        )}
      </TableCell>
      <TableCell>
        <Badge variant={isPublic ? 'default' : 'outline'}>
          {isPublic ? t.research.publishedState : t.research.hiddenState}
        </Badge>
      </TableCell>
      <TableCell>
        {project.updatedAt
          ? new Date(project.updatedAt).toLocaleDateString(LOCALE_TAGS[locale])
          : t.common.none}
      </TableCell>
      <TableCell className={stickyActions}>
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
              {canApprove && !approved && (
                <DropdownMenuItem onClick={() => setReviewOpen(true)}>
                  <Icons.check aria-hidden className='mr-2 h-4 w-4' />
                  {t.research.reviewTitle}
                </DropdownMenuItem>
              )}
              {approved && (
                <DropdownMenuItem
                  disabled={visibility.isPending}
                  onClick={() => setToggleOpen(true)}
                >
                  {isPublic ? (
                    <Icons.eyeOff aria-hidden className='mr-2 h-4 w-4' />
                  ) : (
                    <Icons.eye aria-hidden className='mr-2 h-4 w-4' />
                  )}
                  {isPublic ? t.approvals.hide : t.approvals.show}
                </DropdownMenuItem>
              )}
              {project.pdfUrl && (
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
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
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
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && (
          <ResearchFormDialog project={project} open={editOpen} onOpenChange={setEditOpen} />
        )}
        {reviewOpen && (
          <ResearchReviewDialog project={project} open={reviewOpen} onOpenChange={setReviewOpen} />
        )}
        <VisibilityConfirm
          open={toggleOpen}
          publishing={!isPublic}
          name={title}
          loading={visibility.isPending}
          onClose={() => setToggleOpen(false)}
          onConfirm={() =>
            visibility.mutate({ id: project.id, values: { isPublished: !isPublic } })
          }
        />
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
