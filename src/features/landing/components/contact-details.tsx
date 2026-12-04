import { Icons } from '@/components/icons';
import { getSiteInfo } from '@/features/settings/server';
import { cn } from '@/lib/utils';
import { focusRing } from './primitives';

/** Shared by the footer and the contact page; colours come from the surrounding element. */
export async function ContactDetails({
  className,
  iconClassName
}: {
  className?: string;
  iconClassName?: string;
}) {
  const { contact } = await getSiteInfo();
  const iconClass = cn('mt-0.5 size-4 shrink-0', iconClassName);
  const linkClass = cn('rounded-[4px] hover:underline', focusRing);

  return (
    <address className={cn('flex flex-col gap-3 not-italic', className)}>
      <p className='flex items-start gap-2'>
        <Icons.mapPin className={iconClass} />
        <a href={contact.mapUrl} target='_blank' rel='noopener noreferrer' className={linkClass}>
          {contact.address}
        </a>
      </p>
      <p className='flex items-start gap-2'>
        <Icons.phone className={iconClass} />
        {contact.phoneLine}
      </p>
      <p className='flex items-start gap-2'>
        <Icons.mail className={iconClass} />
        <span className='min-w-0 break-words'>
          <a href={`mailto:${contact.email}`} className={linkClass}>
            {contact.email}
          </a>
          {' · '}
          <a href={contact.website} className={linkClass}>
            {contact.websiteLabel}
          </a>
        </span>
      </p>
    </address>
  );
}
