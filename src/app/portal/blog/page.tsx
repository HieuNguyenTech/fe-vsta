import PageContainer from '@/components/layout/page-container';
import { MyContentList } from '@/features/my-content/components/my-content-list';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const t = await getDashboardDictionary();

  return { title: t.portal.tabs.blog };
}

export default async function PortalBlogPage() {
  const t = await getDashboardDictionary();

  return (
    <PageContainer pageTitle={t.portal.tabs.blog} pageDescription={t.approvals.formHint}>
      <MyContentList kind='blog' />
    </PageContainer>
  );
}
