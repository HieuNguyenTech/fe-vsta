'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { FieldGroup } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { LoadingButton } from '@/components/ui/loading-button';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/features/auth/components/auth-provider';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { useAppForm } from '@/lib/form';
import { settingsMutations } from '../api/queries';
import type { MailSettings } from '../api/types';
import { createMailSchema, type MailValues } from '../schemas/settings';
import { AppPasswordGuide } from './app-password-guide';
import { MailPasswordField } from './mail-password-field';
import { useSaveHandlers } from './use-save-handlers';

export function MailSettingsForm({ mail }: { mail: MailSettings }) {
  const { t } = useDashboardI18n();
  const labels = t.settings.mail;
  const save = useMutation({ ...settingsMutations.mail(), ...useSaveHandlers() });
  const [editingPassword, setEditingPassword] = useState(false);

  const defaultValues: MailValues = {
    host: mail.host ?? '',
    port: mail.port ?? 587,
    user: mail.user ?? '',
    password: '',
    from: mail.from ?? '',
    loginUrl: mail.loginUrl ?? ''
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createMailSchema(t.settings.errors) },
    onSubmit: async ({ value }) => {
      try {
        // An empty password keeps the saved one.
        await save.mutateAsync({ ...value, password: value.password || undefined });
        form.setFieldValue('password', '');
        setEditingPassword(false);
      } catch {
        // Reported by `onError`; the form keeps its values.
      }
    }
  });

  return (
    <div className='flex flex-col gap-6'>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
      >
        <FieldGroup>
          <Badge variant={mail.source === 'none' ? 'destructive' : 'secondary'}>
            {labels.sources[mail.source]}
          </Badge>
          <p className='text-muted-foreground text-sm'>{labels.hint}</p>
          <div className='grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]'>
            <form.AppField
              name='host'
              children={(field) => (
                <field.TextField label={labels.host} placeholder='smtp.gmail.com' />
              )}
            />
            <form.AppField
              name='port'
              children={(field) => <field.TextField label={labels.port} type='number' />}
            />
          </div>
          <form.AppField
            name='user'
            children={(field) => <field.TextField label={labels.user} autoComplete='off' />}
          />
          {/* The same rule as the server: a saved password belongs to one server and account. */}
          <form.Subscribe
            selector={({ values }) =>
              mail.hasPassword &&
              values.host.trim() !== '' &&
              values.user.trim() !== '' &&
              (values.host.trim() !== (mail.host ?? '') ||
                values.port !== mail.port ||
                values.user.trim() !== (mail.user ?? ''))
            }
            children={(mustReenter) => (
              <form.AppField
                name='password'
                children={() => (
                  <MailPasswordField
                    hasPassword={mail.hasPassword}
                    mustReenter={mustReenter}
                    editing={editingPassword}
                    onEditingChange={setEditingPassword}
                  />
                )}
              />
            )}
          />
          <AppPasswordGuide />
          <form.AppField
            name='from'
            children={(field) => (
              <field.TextField label={labels.from} description={labels.fromHint} />
            )}
          />
          <form.AppField
            name='loginUrl'
            children={(field) => (
              <field.TextField
                label={labels.loginUrl}
                description={labels.loginUrlHint}
                type='url'
                placeholder='https://'
              />
            )}
          />
          <form.AppForm>
            <form.SubmitButton className='w-fit'>{t.common.saveChanges}</form.SubmitButton>
          </form.AppForm>
        </FieldGroup>
      </form>

      <Separator />
      <TestMail />
    </div>
  );
}

function TestMail() {
  const { t } = useDashboardI18n();
  const labels = t.settings.mail;
  const { user } = useAuth();
  const [to, setTo] = useState(user.email);
  const test = useMutation(settingsMutations.testMail());

  return (
    <form
      className='flex flex-col gap-2'
      onSubmit={(e) => {
        e.preventDefault();
        test.mutate(to);
      }}
    >
      <label htmlFor='test-mail' className='text-sm font-medium'>
        {labels.test}
      </label>
      <p className='text-muted-foreground text-sm'>{labels.testHint}</p>
      <div className='flex flex-col gap-2 sm:flex-row'>
        <Input
          id='test-mail'
          type='email'
          required
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <LoadingButton type='submit' variant='outline' loading={test.isPending}>
          {labels.send}
        </LoadingButton>
      </div>
      {/* Stays on screen: the answer of the mail server is needed to fix the settings. */}
      {test.isSuccess && (
        <p role='status' className='text-primary text-sm'>
          {interpolate(labels.testSent, { email: test.variables })}
        </p>
      )}
      {test.isError && (
        <p role='alert' className='text-destructive text-sm break-words'>
          {test.error.message}
        </p>
      )}
    </form>
  );
}
