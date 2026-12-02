import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { BannersManager } from '@/features/banners/components/banners-manager';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.banners };
}

export default async function BannersPage() {
  const access = await canAccess(PERMISSIONS.associationManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.banners.title}
      pageDescription={t.banners.description}
    >
      <BannersManager />
    </PageContainer>
  );
}
