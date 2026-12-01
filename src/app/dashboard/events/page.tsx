import Link from 'next/link';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { EventsTable } from '@/features/events/components/events-table';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.events };
}

export default async function EventsPage() {
  const access = await canAccess(PERMISSIONS.eventManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.events.listTitle}
      pageDescription={t.events.listDescription}
      pageHeaderAction={
        access && (
          <Link href='/dashboard/events/new' className={buttonVariants()}>
            <Icons.add className='mr-2 h-4 w-4' /> {t.events.addEvent}
          </Link>
        )
      }
    >
      <EventsTable />
    </PageContainer>
  );
}
