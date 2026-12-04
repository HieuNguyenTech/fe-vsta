'use client';

import { AlertModal } from '@/components/modal/alert-modal';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';

/** Asks before something appears on the website, or leaves it. */
export function VisibilityConfirm({
  open,
  publishing,
  name,
  loading,
  onConfirm,
  onClose
}: {
  open: boolean;
  publishing: boolean;
  name: string;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useDashboardI18n();

  return (
    <AlertModal
      isOpen={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      tone='primary'
      title={interpolate(publishing ? t.approvals.confirmShow : t.approvals.confirmHide, { name })}
      description={publishing ? t.approvals.confirmShowHint : t.approvals.confirmHideHint}
      confirmLabel={publishing ? t.approvals.show : t.approvals.hide}
    />
  );
}
