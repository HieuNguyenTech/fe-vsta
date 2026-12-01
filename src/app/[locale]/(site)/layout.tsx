import { MenuPagesProvider } from '@/features/landing/components/menu-pages-provider';
import { LogoProvider } from '@/features/landing/components/logo-provider';
import { SiteFooter } from '@/features/landing/components/site-footer';
import { SiteHeader } from '@/features/landing/components/site-header';
import { beVietnamPro } from '@/features/landing/font';
import { getMenuPages } from '@/features/landing/menu-pages';
import { getSiteInfo } from '@/features/settings/server';
import { getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [locale, menuPages, { logo }] = await Promise.all([
    getLocale(),
    getMenuPages(),
    getSiteInfo()
  ]);

  return (
    <div
      lang={locale}
      className={cn('vsta-scope bg-vsta-bg-50 text-vsta-fg-950', beVietnamPro.variable)}
    >
      <MenuPagesProvider pages={menuPages}>
        <LogoProvider logo={logo}>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </LogoProvider>
      </MenuPagesProvider>
    </div>
  );
}
