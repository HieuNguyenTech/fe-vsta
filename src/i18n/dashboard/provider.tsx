'use client';

import { createContext, useContext, useMemo } from 'react';
import type { Locale } from '../config';
import type { DashboardDictionary } from './config';

type DashboardI18n = { locale: Locale; t: DashboardDictionary };

const DashboardI18nContext = createContext<DashboardI18n | null>(null);

export function DashboardI18nProvider({
  locale,
  dictionary,
  children
}: {
  locale: Locale;
  dictionary: DashboardDictionary;
  children: React.ReactNode;
}) {
  const value = useMemo(() => ({ locale, t: dictionary }), [locale, dictionary]);

  return <DashboardI18nContext.Provider value={value}>{children}</DashboardI18nContext.Provider>;
}

/** `null` outside the dashboard, for a component the public website shares. */
export function useOptionalDashboardI18n() {
  return useContext(DashboardI18nContext);
}

export function useDashboardI18n() {
  const i18n = useOptionalDashboardI18n();
  if (!i18n) throw new Error('useDashboardI18n must be used inside DashboardI18nProvider');
  return i18n;
}
