'use client';

import { usePathname } from 'next/navigation';
import { LOCALES, type Locale } from '@/i18n/config';
import { useI18n } from '@/i18n/provider';
import { translatePath } from '@/i18n/routes';
import { cn } from '@/lib/utils';
import { useMenuPages } from './menu-pages-provider';
import { focusRing } from './primitives';

const NATIVE_NAMES: Record<Locale, string> = {
  vi: 'Tiếng Việt',
  en: 'English'
};

export function LanguageSwitcher({
  className,
  itemClassName,
  activeClassName,
  inactiveClassName
}: {
  className?: string;
  itemClassName?: string;
  activeClassName?: string;
  inactiveClassName?: string;
}) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const dynamicPages = Object.fromEntries(
    Object.entries(useMenuPages()).map(([id, pages]) => [id, pages.map((page) => page.slug)])
  );

  return (
    <div
      role='group'
      aria-label={t.common.language}
      className={cn('flex rounded-full border p-0.5 text-[13px]/[1.5] font-medium', className)}
    >
      {LOCALES.map((item) => (
        // A full load, so `<html lang>` from the root layout follows the new language.
        <a
          key={item}
          href={item === locale ? pathname : translatePath(pathname, locale, item, dynamicPages)}
          hrefLang={item}
          lang={item}
          title={NATIVE_NAMES[item]}
          aria-current={item === locale ? 'true' : undefined}
          className={cn(
            'rounded-full py-1 uppercase',
            focusRing,
            itemClassName,
            item === locale ? activeClassName : inactiveClassName
          )}
        >
          {item}
        </a>
      ))}
    </div>
  );
}
