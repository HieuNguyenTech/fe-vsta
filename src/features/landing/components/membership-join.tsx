import { Icons } from '@/components/icons';
import { getSiteInfo } from '@/features/settings/server';
import { getDictionary } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { MembershipForm } from './membership-form';
import { focusRing } from './primitives';

const linkClass = cn(
  'w-fit rounded-[4px] text-[13px]/[1.5] font-semibold break-all text-vsta-primary-700 hover:underline',
  focusRing
);

/** Body of the "join the association" page: the process, the documents and the application. */
export async function MembershipJoin() {
  const [{ joinPage: t }, { contact, applicationFormUrl }] = await Promise.all([
    getDictionary(),
    getSiteInfo()
  ]);

  return (
    <div className='flex flex-col gap-6'>
      <section className='flex flex-col gap-4'>
        <h2 className='text-xl/[1.3] font-bold text-vsta-fg-950'>{t.stepsTitle}</h2>
        <ol className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
          {t.steps.map((step, index) => (
            <li
              key={step.title}
              className={cn(
                'flex flex-col gap-2 rounded-[8px] border p-3.5',
                // The applicant starts at the first step.
                index === 0
                  ? 'border-vsta-primary-300 bg-vsta-secondary-100'
                  : 'border-vsta-bg-300 bg-vsta-bg-50'
              )}
            >
              <span
                aria-hidden
                className='flex size-7 items-center justify-center rounded-full bg-vsta-primary-700 text-[13px] font-semibold text-vsta-bg-50'
              >
                {index + 1}
              </span>
              <h3 className='text-sm/[1.4] font-bold text-vsta-fg-950'>{step.title}</h3>
              <p className='text-[13px]/[1.6] text-vsta-fg-700'>{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className='flex flex-col gap-4 rounded-[8px] bg-vsta-bg-100 p-4 md:flex-row md:items-start md:justify-between'>
        <div className='flex min-w-0 flex-col gap-3'>
          <h2 className='text-[15px]/[1.5] font-bold text-vsta-fg-950'>{t.documentsTitle}</h2>
          <ul className='flex flex-col gap-2.5'>
            {t.documents.map((document, index) => (
              <li key={document} className='flex gap-2 text-[13px]/[1.5] text-vsta-fg-900'>
                <Icons.forms aria-hidden className='mt-0.5 size-4 shrink-0 text-vsta-primary-700' />
                {/* The first document is the application form: once uploaded, it is downloaded here. */}
                {index === 0 && applicationFormUrl ? (
                  <a
                    href={applicationFormUrl}
                    download
                    target='_blank'
                    rel='noreferrer'
                    className={cn(linkClass, 'inline-flex items-center gap-1')}
                  >
                    {document}
                    <Icons.download aria-hidden className='size-3.5 shrink-0' />
                    <span className='sr-only'>{t.downloadForm}</span>
                  </a>
                ) : (
                  document
                )}
              </li>
            ))}
          </ul>
        </div>
        <aside className='flex shrink-0 flex-col gap-1.5 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 md:min-w-[190px]'>
          <h2 className='text-sm/[1.4] font-bold text-vsta-fg-950'>{t.supportTitle}</h2>
          <p className='text-[13px]/[1.5] text-vsta-fg-700'>{t.supportOffice}</p>
          <p className='text-[13px]/[1.5] font-semibold text-vsta-primary-700'>{contact.phone}</p>
          <a href={`mailto:${contact.email}`} className={linkClass}>
            {contact.email}
          </a>
        </aside>
      </section>

      <MembershipForm />
    </div>
  );
}
