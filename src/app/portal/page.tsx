import PageContainer from '@/components/layout/page-container';
import { OwnProfile } from '@/features/portal/components/own-profile';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export default async function PortalPage() {
  const { portal } = await getDashboardDictionary();

  return (
    <PageContainer pageTitle={portal.title} pageDescription={portal.profileHint}>
      <OwnProfile />
    </PageContainer>
  );
}
