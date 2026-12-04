import PageContainer from '@/components/layout/page-container';
import { MyContentList } from '@/features/my-content/components/my-content-list';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const t = await getDashboardDictionary();

  return { title: t.portal.tabs.research };
}

export default async function PortalResearchPage() {
  const t = await getDashboardDictionary();

  return (
    <PageContainer pageTitle={t.portal.tabs.research} pageDescription={t.approvals.formHint}>
      <MyContentList kind='research' />
    </PageContainer>
  );
}
