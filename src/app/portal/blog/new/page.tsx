import PageContainer from '@/components/layout/page-container';
import { PostForm } from '@/features/blog/components/post-form';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export default async function PortalNewPostPage() {
  const t = await getDashboardDictionary();

  return (
    <PageContainer pageTitle={t.approvals.create}>
      <PostForm portal />
    </PageContainer>
  );
}
