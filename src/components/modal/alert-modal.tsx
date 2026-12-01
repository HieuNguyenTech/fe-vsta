'use client';

import { Icons } from '@/components/icons';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { LoadingButton } from '@/components/ui/loading-button';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { cn } from '@/lib/utils';

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading: boolean;
  title?: string;
  description?: string;
  confirmLabel?: string;
  /** For a confirmation that removes nothing. */
  tone?: 'destructive' | 'primary';
}

export function AlertModal({
  isOpen,
  onClose,
  onConfirm,
  loading,
  title,
  description,
  confirmLabel,
  tone = 'destructive'
}: AlertModalProps) {
  const { t } = useDashboardI18n();
  const destructive = tone === 'destructive';
  const Icon = destructive ? Icons.trash : Icons.check;

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        // Keep the dialog open while the request is in flight (e.g. Escape key).
        if (!open && !loading) onClose();
      }}
    >
      <AlertDialogContent className='max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto rounded-2xl p-6 shadow-xl data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-md'>
        <div className='flex flex-col items-center gap-4 text-center'>
          <div
            className={cn(
              'flex size-16 items-center justify-center rounded-full ring-8',
              destructive
                ? 'bg-destructive/10 text-destructive ring-destructive/5'
                : 'bg-primary/10 text-primary ring-primary/5'
            )}
          >
            <Icon aria-hidden className='size-8' />
          </div>
          <div className='flex w-full flex-col gap-2'>
            <AlertDialogTitle className='text-xl font-semibold text-balance wrap-anywhere'>
              {title ?? t.common.areYouSure}
            </AlertDialogTitle>
            <AlertDialogDescription className='text-base wrap-anywhere'>
              {description ?? t.common.irreversible}
            </AlertDialogDescription>
          </div>
        </div>
        <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
          <AlertDialogCancel className='w-full' disabled={loading}>
            {t.common.cancel}
          </AlertDialogCancel>
          <LoadingButton
            loading={loading}
            type='button'
            variant={destructive ? 'destructive' : 'default'}
            className={cn(
              'w-full',
              destructive &&
                'bg-destructive text-destructive-foreground hover:bg-destructive/90 dark:bg-destructive dark:hover:bg-destructive/90'
            )}
            onClick={onConfirm}
          >
            {confirmLabel ?? t.common.delete}
          </LoadingButton>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
