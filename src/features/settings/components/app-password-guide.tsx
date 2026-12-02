'use client';

import { Icons } from '@/components/icons';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useDashboardI18n } from '@/i18n/dashboard/provider';

const APP_PASSWORDS_URL = 'https://myaccount.google.com/apppasswords';

/** Gmail refuses the sign-in password over SMTP: it only takes an app password. */
export function AppPasswordGuide() {
  const { t } = useDashboardI18n();
  const labels = t.settings.mail.appPassword;

  return (
    // Static help: the default `alert` role would interrupt screen readers.
    <Alert role='note'>
      <Icons.info aria-hidden />
      <AlertTitle>{labels.title}</AlertTitle>
      <AlertDescription className='flex flex-col gap-2'>
        <p className='mb-0!'>{labels.intro}</p>
        <ol className='list-decimal space-y-1 pl-4'>
          <li>{labels.stepVerify}</li>
          <li>
            {labels.stepOpen}{' '}
            <a
              href={APP_PASSWORDS_URL}
              target='_blank'
              rel='noopener noreferrer'
              className='text-primary inline-flex items-center gap-1 font-medium'
            >
              {labels.link}
              <Icons.externalLink aria-hidden className='size-3.5' />
            </a>
          </li>
          <li>{labels.stepCreate}</li>
          <li>{labels.stepPaste}</li>
        </ol>
        <p>{labels.note}</p>
      </AlertDescription>
    </Alert>
  );
}
