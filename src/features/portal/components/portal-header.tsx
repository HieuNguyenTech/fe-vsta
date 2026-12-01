'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icons } from '@/components/icons';
import { DashboardLanguageSwitcher } from '@/components/layout/dashboard-language-switcher';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/components/auth-provider';
import { signOut } from '@/features/auth/sign-out';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { localePath } from '@/i18n/routes';
import { cn } from '@/lib/utils';

export function PortalHeader() {
  const { locale, t } = useDashboardI18n();
  const { user } = useAuth();
  const pathname = usePathname();
  const tabs = [
    { href: '/portal', label: t.portal.tabs.profile },
    { href: '/portal/varieties', label: t.portal.tabs.varieties }
  ];

  return (
    <header className='bg-background border-b'>
      <div className='mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 pt-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div className='min-w-0'>
            <p className='font-semibold'>{t.portal.title}</p>
            <p className='text-muted-foreground truncate text-sm'>{user.email}</p>
          </div>
          <div className='flex items-center gap-2'>
            <Link href={localePath(locale)} className='text-sm hover:underline'>
              {t.portal.website}
            </Link>
            <DashboardLanguageSwitcher />
            <Button variant='outline' size='sm' onClick={() => signOut(t.layout.signOutFailed)}>
              <Icons.logout aria-hidden className='size-4' />
              {t.layout.signOut}
            </Button>
          </div>
        </div>
        <nav aria-label={t.portal.title} className='flex gap-1'>
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={pathname === tab.href ? 'page' : undefined}
              className={cn(
                'border-b-2 px-3 py-2 text-sm font-medium',
                pathname === tab.href
                  ? 'border-primary text-primary'
                  : 'text-muted-foreground hover:text-foreground border-transparent'
              )}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
