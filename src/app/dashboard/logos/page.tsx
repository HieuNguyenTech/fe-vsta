import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { LogosManager } from '@/features/logos/components/logos-manager';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.logos };
}

export default async function LogosPage() {
  const access = await canAccess(PERMISSIONS.associationManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer access={access} pageTitle={t.logos.title} pageDescription={t.logos.description}>
      <LogosManager />
    </PageContainer>
  );
}
