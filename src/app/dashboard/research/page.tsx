import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { ResearchFormDialogTrigger } from '@/features/research/components/research-form-dialog';
import { ResearchList } from '@/features/research/components/research-list';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.research };
}

export default async function ResearchPage() {
  const access = await canAccess(PERMISSIONS.researchManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.research.title}
      pageDescription={t.research.description}
      pageHeaderAction={<ResearchFormDialogTrigger />}
    >
      <ResearchList />
    </PageContainer>
  );
}
