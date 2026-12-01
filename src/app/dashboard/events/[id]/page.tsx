import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { EventEditor } from '@/features/events/components/event-editor';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.editEvent };
}

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, access] = await Promise.all([params, canAccess(PERMISSIONS.eventManage)]);
  const t = await getDashboardDictionary();

  return (
    <PageContainer access={access} pageTitle={t.events.editEvent}>
      <EventEditor id={id} />
    </PageContainer>
  );
}
