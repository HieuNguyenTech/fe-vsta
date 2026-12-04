import PageContainer from '@/components/layout/page-container';
import { MyContentList } from '@/features/my-content/components/my-content-list';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const t = await getDashboardDictionary();

  return { title: t.portal.tabs.events };
}

export default async function PortalEventsPage() {
  const t = await getDashboardDictionary();

  return (
    <PageContainer pageTitle={t.portal.tabs.events} pageDescription={t.approvals.formHint}>
      <MyContentList kind='event' />
    </PageContainer>
  );
}
