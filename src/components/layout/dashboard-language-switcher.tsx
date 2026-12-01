'use client';

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { isLocale, LOCALE_COOKIE, LOCALES, type Locale } from '@/i18n/config';
import { useDashboardI18n } from '@/i18n/dashboard/provider';

const NATIVE_NAMES: Record<Locale, string> = { vi: 'Tiếng Việt', en: 'English' };

/** The dashboard has no language in its URLs, so the choice is kept in a cookie. */
function changeLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  // A full load, so every string, validation message and `<html lang>` follow the new language.
  window.location.reload();
}

export function DashboardLanguageSwitcher() {
  const { locale, t } = useDashboardI18n();

  return (
    <ToggleGroup
      aria-label={t.layout.language}
      variant='outline'
      size='sm'
      spacing={0}
      value={[locale]}
      onValueChange={(value) => {
        // Pressing the active language again leaves the group empty: nothing to change.
        const next = value[0];
        if (isLocale(next) && next !== locale) changeLocale(next);
      }}
    >
      {LOCALES.map((item) => (
        <ToggleGroupItem
          key={item}
          value={item}
          lang={item}
          aria-label={NATIVE_NAMES[item]}
          title={NATIVE_NAMES[item]}
          className='uppercase'
        >
          {item}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
