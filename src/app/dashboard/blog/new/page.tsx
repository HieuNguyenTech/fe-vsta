import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { PostForm } from '@/features/blog/components/post-form';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.newPost };
}

export default async function NewBlogPostPage() {
  const access = await canAccess(PERMISSIONS.blogManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer access={access} pageTitle={t.blog.addPost}>
      <PostForm />
    </PageContainer>
  );
}
