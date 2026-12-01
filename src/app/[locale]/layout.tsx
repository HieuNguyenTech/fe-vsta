import { notFound } from 'next/navigation';
import { isLocale, LOCALES } from '@/i18n/config';
import { I18nProvider } from '@/i18n/provider';
import { getDictionary, getLocale } from '@/i18n/server';

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<'/[locale]'>) {
  if (!isLocale((await params).locale)) notFound();
  const [locale, dictionary] = await Promise.all([getLocale(), getDictionary()]);

  return (
    <I18nProvider locale={locale} dictionary={dictionary}>
      {children}
    </I18nProvider>
  );
}
