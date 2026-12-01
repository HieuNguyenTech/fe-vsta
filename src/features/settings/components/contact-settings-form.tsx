'use client';

import { useMutation } from '@tanstack/react-query';
import { FieldGroup } from '@/components/ui/field';
import { useAppForm } from '@/lib/form';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { settingsMutations } from '../api/queries';
import type { ContactSettings } from '../api/types';
import { createContactSchema, type ContactValues } from '../schemas/settings';
import { useSaveHandlers } from './use-save-handlers';

export function ContactSettingsForm({ contact }: { contact: ContactSettings }) {
  const { t } = useDashboardI18n();
  const labels = t.settings.contact;
  const save = useMutation({ ...settingsMutations.contact(), ...useSaveHandlers() });

  const defaultValues: ContactValues = {
    address: { vi: contact.address?.vi ?? '', en: contact.address?.en ?? '' },
    phone: contact.phone ?? '',
    fax: contact.fax ?? '',
    email: contact.email ?? '',
    website: contact.website ?? ''
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createContactSchema(t.settings.errors) },
    // Failures are reported by `onError`.
    onSubmit: ({ value }) => save.mutateAsync(value).catch(() => undefined)
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <FieldGroup>
        <p className='text-muted-foreground text-sm'>{t.settings.emptyHint}</p>
        <form.AppField
          name='address.vi'
          children={(field) => <field.TextareaField label={`${labels.address} (VI)`} />}
        />
        <form.AppField
          name='address.en'
          children={(field) => <field.TextareaField label={`${labels.address} (EN)`} />}
        />
        <div className='grid gap-4 sm:grid-cols-2'>
          <form.AppField
            name='phone'
            children={(field) => <field.TextField label={labels.phone} type='tel' maxLength={50} />}
          />
          <form.AppField
            name='fax'
            children={(field) => <field.TextField label={labels.fax} type='tel' maxLength={50} />}
          />
        </div>
        <form.AppField
          name='email'
          children={(field) => <field.TextField label={labels.email} type='email' />}
        />
        <form.AppField
          name='website'
          children={(field) => (
            <field.TextField label={labels.website} type='url' placeholder='https://' />
          )}
        />
        <form.AppForm>
          <form.SubmitButton className='w-fit'>{t.common.saveChanges}</form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}
