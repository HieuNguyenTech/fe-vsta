import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthProvider } from '@/features/auth/components/auth-provider';
import { hasPermissions, PERMISSIONS } from '@/features/auth/permissions';
import { requireUser } from '@/features/auth/server/current-user';
import { PortalHeader } from '@/features/portal/components/portal-header';
import { DashboardI18nProvider } from '@/i18n/dashboard/provider';
import { getDashboardDictionary } from '@/i18n/dashboard/server';
import { getLocale } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { portal } = await getDashboardDictionary();

  return { title: portal.title, robots: { index: false, follow: false } };
}

/** The area of a signed-in member, apart from the dashboard of the office. */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!hasPermissions(user, PERMISSIONS.memberPortal)) redirect('/dashboard');
  const [locale, dictionary] = await Promise.all([getLocale(), getDashboardDictionary()]);

  return (
    <DashboardI18nProvider locale={locale} dictionary={dictionary}>
      <AuthProvider user={user}>
        <div className='flex h-dvh flex-col'>
          <PortalHeader />
          {/* The body does not scroll, so this area does. */}
          <main className='flex-1 overflow-y-auto'>
            <div className='mx-auto w-full max-w-4xl p-4 md:py-6'>{children}</div>
          </main>
        </div>
      </AuthProvider>
    </DashboardI18nProvider>
  );
}
