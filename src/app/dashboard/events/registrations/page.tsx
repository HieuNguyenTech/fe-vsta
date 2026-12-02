import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { RegistrationEventsTable } from '@/features/events/components/registration-events-table';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.eventRegistrations };
}

export default async function AllEventRegistrationsPage() {
  const access = await canAccess(PERMISSIONS.eventRegistrationRead);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.registrations.title}
      pageDescription={t.registrations.allDescription}
    >
      <RegistrationEventsTable />
    </PageContainer>
  );
}
