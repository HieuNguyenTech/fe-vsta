'use client';

import { createContext, useContext } from 'react';
import type { SiteInfo } from '@/features/settings/site-info';

const LogoContext = createContext<SiteInfo['logo'] | null>(null);

/** Hands the logo and name set in the dashboard to Client Components. */
export function LogoProvider({
  logo,
  children
}: {
  logo: SiteInfo['logo'];
  children: React.ReactNode;
}) {
  return <LogoContext.Provider value={logo}>{children}</LogoContext.Provider>;
}

export function useLogo() {
  const logo = useContext(LogoContext);
  if (!logo) throw new Error('useLogo must be used inside LogoProvider');
  return logo;
}
