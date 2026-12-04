import PageContainer from '@/components/layout/page-container';
import { BranchRequests } from '@/features/my-content/components/branch-requests';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const t = await getDashboardDictionary();

  return { title: t.portal.tabs.branches };
}

export default async function PortalBranchesPage() {
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      pageTitle={t.portal.tabs.branches}
      pageDescription={t.approvals.branchesDescription}
    >
      <BranchRequests />
    </PageContainer>
  );
}
