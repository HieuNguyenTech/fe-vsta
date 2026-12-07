'use client';

import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LOCALES, type Locale } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';

/** The language a table shows its content in: that of the dashboard until another is picked. */
export function useContentLocale() {
  const { locale } = useDashboardI18n();
  return useQueryState('content', parseAsStringLiteral(LOCALES).withDefault(locale));
}

/** Text of a record in a language; the other one stands in where it was not written. */
export function pickText(text: Record<Locale, string> | undefined, locale: Locale) {
  return text?.[locale] || text?.[locale === 'vi' ? 'en' : 'vi'] || '';
}

export function ContentLocaleTabs() {
  const { t } = useDashboardI18n();
  const [contentLocale, setContentLocale] = useContentLocale();

  return (
    <Tabs value={contentLocale} onValueChange={(value) => void setContentLocale(value as Locale)}>
      <TabsList className='group-data-horizontal/tabs:h-9'>
        {LOCALES.map((value) => (
          <TabsTrigger key={value} value={value}>
            {t.form.languages[value]}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
