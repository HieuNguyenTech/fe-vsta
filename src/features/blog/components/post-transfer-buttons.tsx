'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { ImportDialog, type ImportColumn } from '@/components/import-dialog';
import { Button } from '@/components/ui/button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { downloadFile } from '@/lib/csv';
import { blogCategoryQueries, blogPostMutations, blogPostQueries } from '../api/queries';
import { exportBlogPosts } from '../api/service';
import type { BlogCategory, BlogPostImportPayload, BlogPostStatus } from '../api/types';
import {
  blogPostsWorkbook,
  downloadBlogTemplate,
  MAX_IMPORT_ROWS,
  readBlogFile,
  STATUS_LABELS
} from '../blog-sheet';

/** The Excel import is hidden for now. */
const SHOW_IMPORT = false;

/** Exports the posts the table shows to Excel, and opens the import of a file. */
export function PostTransferButtons() {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const [filters] = useQueryStates({
    status: parseAsStringEnum<BlogPostStatus>(['draft', 'published']),
    categoryId: parseAsString
  });
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const [posts, categories] = await Promise.all([
        exportBlogPosts({
          status: filters.status ?? undefined,
          categoryId: filters.categoryId ?? undefined
        }),
        queryClient.fetchQuery(blogCategoryQueries.list())
      ]);
      const date = new Date().toISOString().slice(0, 10);
      downloadFile(blogPostsWorkbook(posts, categories), `bai-viet-${date}.xlsx`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t.blog.exportError);
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <Button variant='outline' onClick={() => void handleExport()} disabled={exporting}>
        <Icons.download aria-hidden className='size-4' />
        {t.blog.export}
      </Button>
      {/* Hidden for now; set SHOW_IMPORT to true to bring it back. */}
      {SHOW_IMPORT && (
        <Button variant='outline' onClick={() => setImporting(true)}>
          <Icons.upload aria-hidden className='size-4' />
          {t.blog.import}
        </Button>
      )}
      {/* Mounted while open, so every opening starts without a file. */}
      {importing && <PostImportDialog onClose={() => setImporting(false)} />}
    </>
  );
}

function columns(categories: BlogCategory[]): ImportColumn<BlogPostImportPayload>[] {
  const names = new Map(categories.map((category) => [category.id, category.name.vi]));
  return [
    {
      header: 'Danh mục',
      cell: (post) => names.get(post.categoryId),
      className: 'whitespace-nowrap'
    },
    {
      header: 'Trạng thái',
      cell: (post) => STATUS_LABELS[post.status],
      className: 'whitespace-nowrap'
    },
    { header: 'Tiêu đề (VI)', cell: (post) => post.title.vi, className: 'max-w-64 truncate' },
    { header: 'Tiêu đề (EN)', cell: (post) => post.title.en, className: 'max-w-56 truncate' },
    { header: 'Đường dẫn', cell: (post) => post.slug.vi, className: 'max-w-48 truncate' },
    { header: 'Thẻ', cell: (post) => post.tags.vi.join(', '), className: 'max-w-40 truncate' }
  ];
}

/** Adds posts from a file, in the categories that exist. */
function PostImportDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useQuery(blogCategoryQueries.list());
  const importer = useMutation({
    ...blogPostMutations.import(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: blogPostQueries.all() })
  });

  return (
    <ImportDialog
      title='Nhập bài viết từ file Excel'
      description='Bài viết được thêm với trạng thái ghi trong file. Danh mục phải có sẵn.'
      noun='bài viết'
      onDownloadTemplate={() => downloadBlogTemplate(categories)}
      read={(file) => readBlogFile(file, categories)}
      columns={columns(categories)}
      maxRows={MAX_IMPORT_ROWS}
      onImport={async (posts) => {
        const { created, failed } = await importer.mutateAsync(posts);
        return {
          created,
          failed: failed.map(({ row, title, message }) => ({ row, label: title, message }))
        };
      }}
      onClose={onClose}
    />
  );
}
