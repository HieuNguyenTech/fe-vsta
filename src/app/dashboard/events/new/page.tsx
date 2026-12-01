import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { EventForm } from '@/features/events/components/event-form';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.newEvent };
}

export default async function NewEventPage() {
  const access = await canAccess(PERMISSIONS.eventManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer access={access} pageTitle={t.events.addEvent}>
      <EventForm />
    </PageContainer>
  );
}
