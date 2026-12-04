import PageContainer from '@/components/layout/page-container';
import { ApprovalsList } from '@/features/approvals/components/approvals-list';
import { APPROVER_PERMISSIONS } from '@/features/approvals/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { approvals } = await getDashboardDictionary();

  return { title: approvals.title };
}

export default async function ApprovalsPage() {
  const allowed = await Promise.all(
    APPROVER_PERMISSIONS.map((permission) => canAccess(permission))
  );
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={allowed.some(Boolean)}
      pageTitle={t.approvals.title}
      pageDescription={t.approvals.description}
    >
      <ApprovalsList />
    </PageContainer>
  );
}
