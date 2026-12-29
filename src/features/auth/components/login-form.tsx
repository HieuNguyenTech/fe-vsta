'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { FieldError, FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { useI18n } from '@/i18n/provider';
import { forgotPasswordPath } from '@/i18n/routes';
import { apiClient } from '@/lib/api-client';
import { useAppForm } from '@/lib/form';
import { cn } from '@/lib/utils';
import { createLoginSchema, type LoginValues } from '../schemas/login';
import { authButtonClass, authInputClass, authLinkClass } from './styles';

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const {
    locale,
    t: { login: t }
  } = useI18n();
  const login = useMutation({
    mutationFn: (values: LoginValues) =>
      apiClient<{ data: null }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values)
      }),
    // The server stores the tokens in httpOnly cookies.
    onSuccess: () => {
      window.location.assign('/dashboard/overview');
    }
  });

  const form = useAppForm({
    defaultValues: { email: '', password: '' } as LoginValues,
    validators: { onSubmit: createLoginSchema(t.errors) },
    onSubmit: ({ value }) => login.mutate(value)
  });

  return (
    // method='post' keeps the password out of the URL if submitted before the page is interactive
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
        <form.AppField
          name='password'
          children={(field) => (
            <field.TextField
              label={t.password}
              type={showPassword ? 'text' : 'password'}
              autoComplete='current-password'
              required
              className={cn(authInputClass, 'pr-11')}
              endAdornment={
                <button
                  type='button'
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className='absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground'
                >
                  {showPassword ? <Icons.eyeOff aria-hidden /> : <Icons.eye aria-hidden />}
                </button>
              }
            />
          )}
        />
      </FieldGroup>
      <Link href={forgotPasswordPath(locale)} className={`self-end ${authLinkClass}`}>
        {t.forgotPassword}
      </Link>
      {login.error && <FieldError>{login.error.message}</FieldError>}
      <LoadingButton
        type='submit'
        loading={login.isPending || login.isSuccess}
        className={authButtonClass}
      >
        {t.submit}
      </LoadingButton>
    </form>
  );
}
