import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/features/auth/components/auth-shell';
import { LoginForm } from '@/features/auth/components/login-form';
import { getCurrentUser } from '@/features/auth/server/current-user';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { login } = await getDictionary();

  return { title: login.metaTitle, robots: { index: false, follow: false } };
}

export default async function LoginPage() {
  // Still show the form when the backend is down; submitting it reports the problem.
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect('/dashboard/overview');
  const [locale, { login: t }] = await Promise.all([getLocale(), getDictionary()]);

  return (
    <AuthShell
      backHref={localePath(locale)}
      backLabel={t.backHome}
      title={t.title}
      description={t.description}
    >
      <LoginForm />
    </AuthShell>
  );
}
