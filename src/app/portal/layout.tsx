import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthProvider } from '@/features/auth/components/auth-provider';
import KBar from '@/components/kbar';
import { hasPermissions, PERMISSIONS } from '@/features/auth/permissions';
import { requireUser } from '@/features/auth/server/current-user';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { getPortalNavGroups } from '@/config/nav-config';
import type { CSSProperties } from 'react';
import { cookies } from 'next/headers';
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
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get('sidebar_state')?.value === 'true';
  const portalNavGroups = getPortalNavGroups(dictionary.portal);

  return (
    <DashboardI18nProvider locale={locale} dictionary={dictionary}>
      <AuthProvider user={user}>
        <KBar>
          <SidebarProvider
            defaultOpen={defaultOpen}
            className='h-dvh'
            style={{ '--sidebar-width-icon': '2.375rem' } as CSSProperties}
          >
            <AppSidebar navGroups={portalNavGroups} logoHref='/portal' />
            <SidebarInset className='min-h-0 min-w-0 overflow-hidden md:ring-1 md:ring-foreground/10'>
              <Header />
              <main className='flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto'>
                {children}
              </main>
            </SidebarInset>
          </SidebarProvider>
        </KBar>
      </AuthProvider>
    </DashboardI18nProvider>
  );
}
