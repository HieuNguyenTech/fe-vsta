import Link from 'next/link';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { RegistrationsTable } from '@/features/events/components/registrations-table';
import { getManagedEventTitle } from '@/features/events/server';
import { getDashboardDictionary } from '@/i18n/dashboard/server';
import { getLocale } from '@/i18n/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.eventRegistrations };
}

export default async function EventRegistrationsPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, access, canList, locale, t] = await Promise.all([
    params,
    canAccess(PERMISSIONS.eventRegistrationRead),
    canAccess(PERMISSIONS.eventManage),
    getLocale(),
    getDashboardDictionary()
  ]);
  // The name of the event needs the permission to read events; the list does not.
  const title = access && canList ? await getManagedEventTitle(id) : null;

  return (
    <PageContainer
      access={access}
      pageTitle={t.registrations.title}
      pageDescription={title?.[locale] ?? t.registrations.description}
      pageHeaderAction={
        access &&
        canList && (
          <Link href='/dashboard/events' className={buttonVariants({ variant: 'outline' })}>
            <Icons.chevronLeft className='mr-1 h-4 w-4' /> {t.registrations.back}
          </Link>
        )
      }
    >
      <RegistrationsTable eventId={id} />
    </PageContainer>
  );
}
