import PageContainer from '@/components/layout/page-container';
import { EventForm } from '@/features/events/components/event-form';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export default async function PortalNewEventPage() {
  const t = await getDashboardDictionary();

  return (
    <PageContainer pageTitle={t.approvals.create}>
      <EventForm portal />
    </PageContainer>
  );
}
