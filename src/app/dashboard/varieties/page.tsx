import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { VarietiesTable } from '@/features/varieties/components/varieties-table';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.varieties };
}

export default async function VarietiesPage() {
  const access = await canAccess(PERMISSIONS.productRead);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.varieties.title}
      pageDescription={t.varieties.description}
    >
      <VarietiesTable />
    </PageContainer>
  );
}
