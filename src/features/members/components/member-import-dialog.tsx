'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ImportDialog, type ImportColumn } from '@/components/import-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { memberMutations, memberQueries } from '../api/queries';
import type { MemberPayload } from '../api/types';
import {
  downloadMemberTemplate,
  FIELD_LABELS,
  MAX_IMPORT_ROWS,
  readMemberFile,
  TYPE_LABELS
} from '../member-sheet';

const COLUMNS: ImportColumn<MemberPayload>[] = [
  {
    header: 'Loại',
    cell: (member) => TYPE_LABELS[member.applicantType],
    className: 'whitespace-nowrap'
  },
  { header: 'Tên', cell: (member) => member.name, className: 'max-w-56 truncate' },
  { header: 'Email', cell: (member) => member.email },
  { header: 'Điện thoại', cell: (member) => member.phone },
  { header: 'Tỉnh / TP', cell: (member) => member.province },
  {
    header: 'Lĩnh vực',
    cell: (member) => member.field && FIELD_LABELS[member.field as keyof typeof FIELD_LABELS],
    className: 'whitespace-nowrap'
  },
  { header: 'Năm', cell: (member) => member.joinedYear }
];

/** Adds members from a file; the office chooses whether their passwords are mailed. */
export function MemberImportDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [sendInvitation, setSendInvitation] = useState(true);
  const importer = useMutation({
    ...memberMutations.import(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: memberQueries.all() })
  });

  return (
    <ImportDialog
      title='Nhập hội viên từ file Excel'
      description='Các hội viên được duyệt và mở tài khoản ngay.'
      noun='hội viên'
      onDownloadTemplate={downloadMemberTemplate}
      read={readMemberFile}
      columns={COLUMNS}
      maxRows={MAX_IMPORT_ROWS}
      options={
        <label className='flex cursor-pointer items-start gap-3 rounded-md border p-3'>
          <Checkbox
            checked={sendInvitation}
            onCheckedChange={(checked) => setSendInvitation(checked === true)}
            className='mt-0.5'
          />
          <span className='space-y-0.5'>
            <span className='block text-sm font-medium'>Gửi email mật khẩu</span>
            <span className='text-muted-foreground block text-xs'>
              Mỗi hội viên mới nhận email có tài khoản và mật khẩu tạm. Bỏ chọn để chỉ tạo tài
              khoản; có thể gửi sau trong chi tiết hội viên.
            </span>
          </span>
        </label>
      }
      reviewNote={sendInvitation ? 'Sẽ gửi email mật khẩu' : 'Không gửi email mật khẩu'}
      onImport={async (members) => {
        const { created, failed } = await importer.mutateAsync({ members, sendInvitation });
        return {
          created,
          failed: failed.map(({ row, email, message }) => ({ row, label: email, message }))
        };
      }}
      onClose={onClose}
    />
  );
}
