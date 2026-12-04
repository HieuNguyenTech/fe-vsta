'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { ContentLocaleTabs, pickText, useContentLocale } from '@/components/content-locale-tabs';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { pageContentQueries } from '../api/queries';
import type { ContentPageKey } from '../pages';
import { PageContentDialog } from './page-content-dialog';

/** The fixed pages of one section: only their content can be changed. */
export function SectionPagesTable({ pageKeys }: { pageKeys: readonly ContentPageKey[] }) {
  const { t } = useDashboardI18n();

  return (
    <div className='flex flex-col gap-3'>
      <ContentLocaleTabs />
      <div className='overflow-x-auto rounded-lg border'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.pageContent.page}</TableHead>
              <TableHead>{t.common.description}</TableHead>
              <TableHead>{t.common.slug}</TableHead>
              <TableHead className='w-24 text-right'>{t.common.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageKeys.map((key) => (
              <PageRow key={key} pageKey={key} />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function PageRow({ pageKey }: { pageKey: ContentPageKey }) {
  const [editOpen, setEditOpen] = useState(false);
  const page = useQuery(pageContentQueries.detail(pageKey));
  const { t } = useDashboardI18n();
  const [contentLocale] = useContentLocale();
  const name = t.pageContent.names[pageKey];

  function summary() {
    if (page.isPending) return '…';
    if (page.isError) return page.error.message;
    if (!page.data.updatedAt) return t.pageContent.notWritten;
    return pickText(page.data.description, contentLocale) || t.introduction.noDescription;
  }

  return (
    <TableRow>
      <TableCell className='font-medium'>{name}</TableCell>
      <TableCell className='max-w-80 min-w-56 whitespace-normal'>
        <p
          role={page.isError ? 'alert' : undefined}
          className='text-muted-foreground line-clamp-2 break-words'
        >
          {summary()}
        </p>
      </TableCell>
      <TableCell>
        <div className='text-muted-foreground flex flex-col text-xs'>
          <span>{localePath(contentLocale, pageKey)}</span>
        </div>
      </TableCell>
      <TableCell className='text-right'>
        <Button
          variant='ghost'
          size='icon'
          aria-label={interpolate(t.common.editItem, { name })}
          // The form starts from the saved content, so it waits for it.
          disabled={!page.data}
          onClick={() => setEditOpen(true)}
        >
          <Icons.edit className='h-4 w-4' />
        </Button>
        {/* Mounted on demand, so the form always starts from the latest data. */}
        {editOpen && page.data && (
          <PageContentDialog
            pageKey={pageKey}
            page={page.data}
            open={editOpen}
            onOpenChange={setEditOpen}
          />
        )}
      </TableCell>
    </TableRow>
  );
}
