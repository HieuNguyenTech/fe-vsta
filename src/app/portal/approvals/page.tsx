import PageContainer from '@/components/layout/page-container';
import { ApprovalsList } from '@/features/approvals/components/approvals-list';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const t = await getDashboardDictionary();

  return { title: t.portal.tabs.approvals };
}

export default async function PortalApprovalsPage() {
  const t = await getDashboardDictionary();

  return (
    <PageContainer pageTitle={t.portal.tabs.approvals} pageDescription={t.approvals.ownDescription}>
      <ApprovalsList own />
    </PageContainer>
  );
}
