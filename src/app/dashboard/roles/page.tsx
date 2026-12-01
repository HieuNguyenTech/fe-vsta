import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { RoleFormSheetTrigger } from '@/features/roles/components/role-form-sheet';
import { RolesTable } from '@/features/roles/components/roles-table';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.roles };
}

export default async function RolesPage() {
  const access = await canAccess(PERMISSIONS.roleRead);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.roles.title}
      pageDescription={t.roles.description}
      pageHeaderAction={access && <RoleFormSheetTrigger />}
    >
      <RolesTable />
    </PageContainer>
  );
}
