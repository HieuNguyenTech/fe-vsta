import type { Metadata } from 'next';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { login } = await getDictionary();

  return {
    title: login.reset.metaTitle,
    robots: { index: false, follow: false },
    // The token in the URL must not travel to other sites.
    referrer: 'no-referrer'
  };
}

export default async function ResetPasswordPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const [{ token }, locale, { login: t }] = await Promise.all([
    searchParams,
    getLocale(),
    getDictionary()
  ]);

  return (
    <AuthShell
      backHref={localePath(locale, 'login')}
      backLabel={t.backToLogin}
      title={t.reset.title}
      description={t.reset.description}
    >
      <ResetPasswordForm token={typeof token === 'string' ? token : ''} />
    </AuthShell>
  );
}
