import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { BranchFormDialogTrigger } from '@/features/branches/components/branch-form-dialog';
import { BranchesTable } from '@/features/branches/components/branches-table';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.branches };
}

export default async function BranchesPage() {
  const access = await canAccess(PERMISSIONS.memberRead);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.branches.title}
      pageDescription={t.branches.description}
      pageHeaderAction={<BranchFormDialogTrigger />}
    >
      <BranchesTable />
    </PageContainer>
  );
}
