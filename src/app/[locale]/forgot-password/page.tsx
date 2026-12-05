import type { Metadata } from 'next';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { ForgotPasswordForm } from '@/features/auth/components/forgot-password-form';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { login } = await getDictionary();

  return { title: login.forgot.metaTitle, robots: { index: false, follow: false } };
}

export default async function ForgotPasswordPage() {
  const [locale, { login: t }] = await Promise.all([getLocale(), getDictionary()]);

  return (
    <AuthShell
      backHref={localePath(locale, 'login')}
      backLabel={t.backToLogin}
      title={t.forgot.title}
      description={t.forgot.description}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
