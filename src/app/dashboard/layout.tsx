import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { InfoSidebar } from '@/components/layout/info-sidebar';
import { InfobarProvider } from '@/components/ui/infobar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AuthProvider } from '@/features/auth/components/auth-provider';
import { NoAccess } from '@/features/auth/components/no-access';
import { isMemberOnly } from '@/features/auth/permissions';
import { requireUser } from '@/features/auth/server/current-user';
import { getDashboardDictionary } from '@/i18n/dashboard/server';
import { DashboardI18nProvider } from '@/i18n/dashboard/provider';
import { getLocale } from '@/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getDashboardDictionary();

  return {
    title: meta.title,
    description: meta.description,
    robots: {
      index: false,
      follow: false
    }
  };
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (isMemberOnly(user)) redirect('/portal');
  const [locale, dictionary] = await Promise.all([getLocale(), getDashboardDictionary()]);
  // An account without any permission has nothing to manage here.
  if (!user.isSuperAdmin && user.permissions.length === 0) {
    return (
      <DashboardI18nProvider locale={locale} dictionary={dictionary}>
        <NoAccess email={user.email} />
      </DashboardI18nProvider>
    );
  }
  // Persisting the sidebar state in the cookie.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get('sidebar_state')?.value === 'true';
  return (
    <DashboardI18nProvider locale={locale} dictionary={dictionary}>
      <AuthProvider user={user}>
        <KBar>
          {/* Fixed-height shell: the sidebar sits on the --sidebar canvas and the page is an
          inset panel with a single scroller, so nothing needs calc(100vh - header) maths.
          The 2.375rem icon rail leaves 12px either side of the 32px icons. */}
          <SidebarProvider
            defaultOpen={defaultOpen}
            className='h-dvh'
            style={{ '--sidebar-width-icon': '2.375rem' } as CSSProperties}
          >
            <a
              href='#main-content'
              className='bg-background ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-50 focus:ring-2'
            >
              {dictionary.layout.skipToContent}
            </a>
            <AppSidebar />
            <SidebarInset
              id='main-content'
              tabIndex={-1}
              className='md:ring-foreground/10 min-h-0 min-w-0 overflow-hidden outline-none md:ring-1'
            >
              <Header />
              <InfobarProvider defaultOpen={false} className='min-h-0'>
                <div
                  data-slot='page-scroller'
                  className='flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto'
                >
                  {children}
                </div>
                <InfoSidebar side='right' />
              </InfobarProvider>
            </SidebarInset>
          </SidebarProvider>
        </KBar>
      </AuthProvider>
    </DashboardI18nProvider>
  );
}
