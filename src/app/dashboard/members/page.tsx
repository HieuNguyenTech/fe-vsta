import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { ApplicationsTable } from '@/features/members/components/members-table';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.applications };
}

export default async function MemberApplicationsPage() {
  const access = await canAccess(PERMISSIONS.memberRead);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.members.applicationsTitle}
      pageDescription={t.members.applicationsDescription}
    >
      <ApplicationsTable />
    </PageContainer>
  );
}
