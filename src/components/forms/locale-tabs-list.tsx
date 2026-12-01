'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { interpolate } from '@/i18n/format';
import { Icons } from '@/components/icons';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LOCALES, type Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

type FieldMetaMap = Partial<Record<string, { isValid: boolean }>>;

/** How many fields of one language, named like `title.vi`, currently show an error. */
export function countLocaleErrors(fieldMeta: FieldMetaMap, locale: Locale) {
  return Object.entries(fieldMeta).filter(
    ([name, meta]) => name.endsWith(`.${locale}`) && meta?.isValid === false
  ).length;
}

/**
 * Language tabs that point out the errors of the language that is not on screen. Use inside
 * `<Tabs>`, with the form's `fieldMeta`.
 */
export function LocaleTabsList({ fieldMeta }: { fieldMeta: FieldMetaMap }) {
  const { t } = useDashboardI18n();

  return (
    <TabsList aria-label={t.form.editingLanguage}>
      {LOCALES.map((locale) => {
        const errors = countLocaleErrors(fieldMeta, locale);
        return (
          <TabsTrigger
            key={locale}
            value={locale}
            // The active tab sets its own text color, so both states are overridden.
            className={cn(errors > 0 && 'text-destructive! hover:text-destructive')}
          >
            {t.form.languages[locale]}
            {errors > 0 && (
              <>
                <Icons.alertCircle aria-hidden className='size-4' />
                <span aria-hidden className='tabular-nums'>
                  {errors}
                </span>
                <span className='sr-only'>
                  {interpolate(t.form.fieldsToCheck, { count: errors })}
                </span>
              </>
            )}
          </TabsTrigger>
        );
      })}
    </TabsList>
  );
}
