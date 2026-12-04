import PageContainer from '@/components/layout/page-container';
import { MyContentEditor } from '@/features/my-content/components/my-content-editor';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export default async function PortalEditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, t] = await Promise.all([params, getDashboardDictionary()]);

  return (
    <PageContainer pageTitle={t.common.update}>
      <MyContentEditor kind='event' id={id} />
    </PageContainer>
  );
}
