'use client';

import { useMutation } from '@tanstack/react-query';
import { FieldError, FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { useI18n } from '@/i18n/provider';
import { useAppForm } from '@/lib/form';
import { passwordResetError, requestPasswordReset } from '../api/password-reset';
import { createForgotPasswordSchema, type ForgotPasswordValues } from '../schemas/password-reset';
import { authButtonClass, authInputClass } from './styles';

export function ForgotPasswordForm() {
  const {
    t: { login: t }
  } = useI18n();
  const request = useMutation({
    mutationFn: ({ email }: ForgotPasswordValues) => requestPasswordReset(email)
  });

  const form = useAppForm({
    defaultValues: { email: '' } as ForgotPasswordValues,
    validators: { onSubmit: createForgotPasswordSchema(t.errors) },
    onSubmit: ({ value }) => request.mutate(value)
  });

  if (request.isSuccess) {
    return (
      <p role='status' className='rounded-xl bg-vsta-primary-100 p-4 text-sm leading-6'>
        {t.forgot.sent.replace('{email}', () => request.variables.email)}
      </p>
    );
  }

  return (
    <form
      method='post'
      className='flex flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <FieldGroup>
        <form.AppField
          name='email'
          children={(field) => (
            <field.TextField
              label={t.email}
              type='email'
              autoComplete='username'
              required
              className={authInputClass}
            />
          )}
        />
      </FieldGroup>
      {request.error && <FieldError>{passwordResetError(request.error, t.errors)}</FieldError>}
      <LoadingButton type='submit' loading={request.isPending} className={authButtonClass}>
        {t.forgot.submit}
      </LoadingButton>
    </form>
  );
}
