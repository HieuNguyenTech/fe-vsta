import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { ContentPagesTabs } from '@/features/page-content/components/content-pages-tabs';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.introduction };
}

export default async function IntroductionPage() {
  const access = await canAccess(PERMISSIONS.associationManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.introduction.title}
      pageDescription={t.introduction.description}
    >
      <ContentPagesTabs />
    </PageContainer>
  );
}
