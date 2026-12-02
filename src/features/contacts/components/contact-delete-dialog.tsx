'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertModal } from '@/components/modal/alert-modal';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { contactMutations, contactQueries } from '../api/queries';
import type { Contact } from '../api/types';

/** Confirms the deletion of a request. Mount it only while it is open. */
export function ContactDeleteDialog({
  contact,
  onClose,
  onDeleted
}: {
  contact: Contact;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const remove = useMutation({
    ...contactMutations.delete(),
    onSuccess: () => {
      toast.success(t.contacts.deleted);
      onClose();
      onDeleted?.();
    },
    onError: (error) => toast.error(error.message),
    // Only the lists: the deleted request has no detail to load again.
    onSettled: () => queryClient.invalidateQueries({ queryKey: contactQueries.lists() })
  });

  return (
    <AlertModal
      isOpen
      onClose={onClose}
      onConfirm={() => remove.mutate(contact.id)}
      loading={remove.isPending}
      title={interpolate(t.common.confirmDelete, { name: contact.name })}
      description={t.common.irreversible}
      confirmLabel={t.common.delete}
    />
  );
}
