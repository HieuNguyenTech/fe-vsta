import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { UserFormSheetTrigger } from '@/features/users/components/user-form-sheet';
import { UsersTable } from '@/features/users/components/users-table';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.users };
}

export default async function UsersPage() {
  const access = await canAccess(PERMISSIONS.userRead);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.users.title}
      pageDescription={t.users.description}
      pageHeaderAction={access && <UserFormSheetTrigger />}
    >
      <UsersTable />
    </PageContainer>
  );
}
