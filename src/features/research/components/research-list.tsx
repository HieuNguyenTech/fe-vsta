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
import { ListTable } from '@/components/data-table/list-table';
import { TablePagination } from '@/components/data-table/table-pagination';
import { TableSearch } from '@/components/data-table/table-search';
import { useClampPage, useListParams } from '@/hooks/use-list-params';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { TableCell, TableRow } from '@/components/ui/table';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { researchMutations, researchQueries } from '../api/queries';
import type { ResearchProject } from '../api/types';
import { ResearchFormDialog } from './research-form-dialog';
import { ResearchReviewDialog } from './research-review-dialog';

export function ResearchList() {
  const { t } = useDashboardI18n();
  const list = useListParams();
  const projects = useQuery(researchQueries.page(list.query));
  const items = projects.data?.data ?? [];
  useClampPage(
    list.query.page,
    projects.data?.meta.totalPages,
    projects.isPlaceholderData,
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
      isLoading={projects.isPending}
      error={projects.error}
      isEmpty={items.length === 0}
      emptyText={list.query.search ? t.table.noResults : t.research.empty}
      columns={[
        { header: t.research.code },
        { header: t.research.name },
        { header: t.research.objective },
        { header: t.research.field },
        { header: t.research.leader },
        { header: t.research.hostOrganization },
        { header: t.approvals.period },
        { header: t.research.status },
        { header: t.approvals.approvalState },
        { header: t.approvals.publicState },
        { header: t.approvals.updatedAt },
        { header: t.common.actions, className: stickyActions }
      ]}
      pagination={
        <TablePagination {...list.pagination(projects.data?.meta)} label={t.gallery.pagination} />
      }
    >
      {items.map((project) => (
        <ResearchRow key={project.id} project={project} />
      ))}
    </ListTable>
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
            visibility.mutate({
              id: project.id,
              values: { isPublished: !isPublic }
            })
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
