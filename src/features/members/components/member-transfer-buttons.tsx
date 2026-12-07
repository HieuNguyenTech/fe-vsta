'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { downloadFile } from '@/lib/csv';
import { exportMembers } from '../api/service';
import { membersWorkbook } from '../member-sheet';
import { MemberImportDialog } from './member-import-dialog';

/** Exports the approved members to a CSV file, and opens the import of one. */
export function MemberTransferButtons() {
  const { t } = useDashboardI18n();
  const { can } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const members = await exportMembers(['approved']);
      const date = new Date().toISOString().slice(0, 10);
      downloadFile(membersWorkbook(members), `danh-sach-hoi-vien-${date}.xlsx`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t.members.exportError);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className='flex flex-wrap gap-2'>
      <Button variant='outline' onClick={() => void handleExport()} disabled={exporting}>
        <Icons.download aria-hidden className='size-4' />
        {t.members.export}
      </Button>
      {can(PERMISSIONS.memberManage) && (
        <Button variant='outline' onClick={() => setImporting(true)}>
          <Icons.upload aria-hidden className='size-4' />
          {t.members.import}
        </Button>
      )}
      {/* Mounted while open, so every opening starts without a file. */}
      {importing && <MemberImportDialog onClose={() => setImporting(false)} />}
    </div>
  );
}
