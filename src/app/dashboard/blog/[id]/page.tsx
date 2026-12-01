import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { PostEditor } from '@/features/blog/components/post-editor';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.editPost };
}

export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, access] = await Promise.all([params, canAccess(PERMISSIONS.blogManage)]);
  const t = await getDashboardDictionary();

  return (
    <PageContainer access={access} pageTitle={t.blog.editPost}>
      <PostEditor id={id} />
    </PageContainer>
  );
}
