import { Icons } from '@/components/icons';
import { getSiteInfo } from '@/features/settings/server';
import { getDictionary } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { containerClass, focusRing } from './primitives';
import { ContactForm } from './contact-form';

export async function ContactPage() {
  const [{ common, contactPage: t }, { contact }] = await Promise.all([
    getDictionary(),
    getSiteInfo()
  ]);
  const label = common.menu.contact.label;

  return (
    <>
      <section className='border-b border-vsta-bg-300 bg-vsta-bg-100'>
        <div className={cn(containerClass, 'py-8 lg:py-9')}>
          <div className='mb-3 flex items-center gap-2 text-sm text-vsta-fg-600'>
            <span>{common.menu.home.label}</span>
            <Icons.chevronRight className='size-3.5' />
            <span className='text-vsta-primary-700'>{label}</span>
          </div>
          <div className='mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] text-vsta-primary-700'>
            <span className='h-0.5 w-5 bg-vsta-accent-500' />
            {label}
          </div>
          <h1 className='max-w-[700px] text-3xl/[1.2] font-bold text-vsta-fg-950 lg:text-[34px]'>
            {t.title}
          </h1>
          <p className='mt-3 max-w-[650px] text-sm/[1.6] text-vsta-fg-700'>{t.description}</p>
        </div>
      </section>

      <section
        className={cn(
          containerClass,
          'grid items-start gap-6 py-10 lg:grid-cols-[349px_minmax(0,1fr)] lg:py-10'
        )}
      >
        <aside className='rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-50 p-5'>
          <h2 className='mb-4 text-base font-bold text-vsta-fg-950'>{t.infoTitle}</h2>
          <div className='divide-y divide-vsta-bg-200'>
            <ContactRow icon={Icons.mapPin} label={t.address}>
              <a
                href={contact.mapUrl}
                target='_blank'
                rel='noopener noreferrer'
                className={cn('rounded-[4px] hover:underline', focusRing)}
              >
                {contact.address}
              </a>
            </ContactRow>
            <ContactRow icon={Icons.phone} label={t.phone}>
              {contact.phone}
            </ContactRow>
            <ContactRow icon={Icons.printer} label={t.fax}>
              {contact.fax}
            </ContactRow>
            <ContactRow icon={Icons.mail} label={t.email}>
              {contact.email}
            </ContactRow>
            <ContactRow icon={Icons.globe} label={t.website}>
              {contact.websiteLabel}
            </ContactRow>
          </div>
          <iframe
            src={contact.mapEmbedUrl}
            title={t.mapTitle}
            loading='lazy'
            referrerPolicy='no-referrer-when-downgrade'
            className='mt-4 h-64 w-full rounded-[6px] border border-vsta-bg-300'
          />
          <a
            href={contact.mapUrl}
            target='_blank'
            rel='noopener noreferrer'
            className={cn(
              'mt-3 inline-flex items-center gap-1.5 rounded-[4px] text-sm font-medium text-vsta-primary-700 hover:underline',
              focusRing
            )}
          >
            <Icons.mapPin className='size-4' />
            {t.openMap}
          </a>
        </aside>

        <div className='rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-50 p-6'>
          <h2 className='text-2xl font-bold text-vsta-fg-950'>{t.formTitle}</h2>
          <p className='mt-3 text-xs text-vsta-fg-700'>{t.requiredNote}</p>
          <ContactForm />
        </div>
      </section>
    </>
  );
}

function ContactRow({
  icon: Icon,
  label,
  children
}: {
  icon: typeof Icons.mapPin;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className='flex gap-3 py-3 text-sm text-vsta-fg-900 first:pt-0 last:pb-0'>
      <span className='flex size-7 shrink-0 items-center justify-center rounded-full bg-vsta-secondary-100 text-vsta-primary-700'>
        <Icon className='size-3.5' />
      </span>
      <div className='min-w-0'>
        <div className='text-xs text-vsta-fg-600'>{label}</div>
        <div className='mt-0.5 break-words leading-5'>{children}</div>
      </div>
    </div>
  );
}
