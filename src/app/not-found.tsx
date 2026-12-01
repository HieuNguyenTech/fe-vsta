'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useSyncExternalStore } from 'react';

import { Button } from '@/components/ui/button';
import { isLocale } from '@/i18n/config';
import en from '@/i18n/locales/en/not-found.json';
import vi from '@/i18n/locales/vi/not-found.json';
import { localePath } from '@/i18n/routes';

const noopSubscribe = () => () => {};

export default function NotFound() {
  const router = useRouter();
  const [, segment] = usePathname().split('/');
  const locale = isLocale(segment) ? segment : undefined;
  // Without a language in the URL, as in the dashboard, `<html lang>` tells it.
  const htmlLang = useSyncExternalStore(
    noopSubscribe,
    () => document.documentElement.lang,
    () => 'en'
  );
  const t = (locale ?? htmlLang) === 'vi' ? vi : en;

  return (
    <div className='absolute top-1/2 left-1/2 mb-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-center'>
      <span className='from-foreground bg-linear-to-b to-transparent bg-clip-text text-[10rem] leading-none font-extrabold text-transparent'>
        404
      </span>
      <h2 className='font-heading my-2 text-2xl font-bold'>{t.title}</h2>
      <p>{t.description}</p>
      <div className='mt-8 flex justify-center gap-2'>
        <Button onClick={() => router.back()} variant='default' size='lg'>
          {t.back}
        </Button>
        <Button
          onClick={() => router.push(locale ? localePath(locale) : '/dashboard')}
          variant='ghost'
          size='lg'
        >
          {t.home}
        </Button>
      </div>
    </div>
  );
}
