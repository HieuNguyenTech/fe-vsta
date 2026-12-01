import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { BannerFormSheetTrigger } from '@/features/banners/components/banner-form-sheet';
import { BannersTable } from '@/features/banners/components/banners-table';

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
      pageHeaderAction={access && <BannerFormSheetTrigger />}
    >
      <BannersTable />
    </PageContainer>
  );
}
