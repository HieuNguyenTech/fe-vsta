import PageContainer from '@/components/layout/page-container';
import { OwnVarietyAddButton } from '@/features/varieties/components/own-variety-add-button';
import { OwnVarieties } from '@/features/varieties/components/own-varieties';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.varieties };
}

export default async function PortalVarietiesPage() {
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      pageTitle={t.varieties.title}
      pageDescription={t.varieties.reviewHint}
      pageHeaderAction={<OwnVarietyAddButton />}
    >
      <OwnVarieties />
    </PageContainer>
  );
}
