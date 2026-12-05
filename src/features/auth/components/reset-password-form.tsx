'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { FieldError, FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { useI18n } from '@/i18n/provider';
import { forgotPasswordPath } from '@/i18n/routes';
import { ApiError } from '@/lib/api-client';
import { useAppForm } from '@/lib/form';
import { passwordResetError, resetPassword } from '../api/password-reset';
import { createResetPasswordSchema, type ResetPasswordValues } from '../schemas/password-reset';
import { authButtonClass, authInputClass, authLinkClass } from './styles';

export function ResetPasswordForm({ token }: { token: string }) {
  const {
    locale,
    t: { login: t }
  } = useI18n();
  const reset = useMutation({
    mutationFn: ({ newPassword }: ResetPasswordValues) => resetPassword({ token, newPassword })
  });

  const form = useAppForm({
    defaultValues: { newPassword: '', confirmPassword: '' } as ResetPasswordValues,
    validators: { onSubmit: createResetPasswordSchema(t.errors) },
    onSubmit: ({ value }) => reset.mutate(value)
  });

  if (reset.isSuccess) {
    return (
      <p role='status' className='rounded-xl bg-vsta-primary-100 p-4 text-sm leading-6'>
        {t.reset.done}
      </p>
    );
  }

  // The password passed the same rules as the backend's, so a 400 is about the link.
  const badLink = !token || (reset.error instanceof ApiError && reset.error.status === 400);

  if (badLink) {
    return (
      <div className='flex flex-col items-start gap-3'>
        <FieldError>{t.reset.invalidLink}</FieldError>
        <Link href={forgotPasswordPath(locale)} className={authLinkClass}>
          {t.reset.requestAgain}
        </Link>
      </div>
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
          name='newPassword'
          children={(field) => (
            <field.TextField
              label={t.reset.newPassword}
              type='password'
              autoComplete='new-password'
              required
              className={authInputClass}
            />
          )}
        />
        <form.AppField
          name='confirmPassword'
          children={(field) => (
            <field.TextField
              label={t.reset.confirmPassword}
              type='password'
              autoComplete='new-password'
              required
              className={authInputClass}
            />
          )}
        />
      </FieldGroup>
      {reset.error && <FieldError>{passwordResetError(reset.error, t.errors)}</FieldError>}
      <LoadingButton type='submit' loading={reset.isPending} className={authButtonClass}>
        {t.reset.submit}
      </LoadingButton>
    </form>
  );
}
