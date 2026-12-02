'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useAuth } from '@/features/auth/components/auth-provider';
import { PERMISSIONS } from '@/features/auth/permissions';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { contactMutations, contactQueries } from '../api/queries';
import { CONTACT_STATUSES, type Contact, type ContactStatus } from '../api/types';

const VARIANTS = {
  new: 'default',
  in_progress: 'secondary',
  resolved: 'outline'
} as const;

function ContactStatusBadge({ status }: { status: ContactStatus }) {
  const { t } = useDashboardI18n();

  return <Badge variant={VARIANTS[status]}>{t.contacts.statuses[status]}</Badge>;
}

/** The status of a request: a choice for who may change it, else a label. */
export function ContactStatusControl({ contact }: { contact: Contact }) {
  const { t } = useDashboardI18n();
  const { can } = useAuth();
  const queryClient = useQueryClient();
  const update = useMutation({
    ...contactMutations.update(),
    onSuccess: () => toast.success(t.contacts.statusUpdated),
    onError: (error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: contactQueries.all() })
  });

  if (!can(PERMISSIONS.contactManage)) return <ContactStatusBadge status={contact.status} />;

  const items = CONTACT_STATUSES.map((status) => ({
    value: status,
    label: t.contacts.statuses[status]
  }));
  // The choice shows at once, while it is being saved.
  const shown = (update.isPending && update.variables.changes.status) || contact.status;

  return (
    <Select
      items={items}
      value={shown}
      disabled={update.isPending}
      onValueChange={(status) => {
        if (status && status !== contact.status) {
          update.mutate({ id: contact.id, changes: { status } });
        }
      }}
    >
      <SelectTrigger
        size='sm'
        className='w-36'
        aria-label={interpolate(t.contacts.changeStatus, { name: contact.name })}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
