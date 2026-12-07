import { getDashboardDictionary } from '@/i18n/dashboard/server';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { PostTransferButtons } from '@/features/blog/components/post-transfer-buttons';
import { PostsTable } from '@/features/blog/components/posts-table';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.posts };
}

export default async function BlogPostsPage() {
  const access = await canAccess(PERMISSIONS.blogManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.blog.listTitle}
      pageDescription={t.blog.listDescription}
      pageHeaderAction={
        access && (
          <div className='flex flex-wrap gap-2'>
            <PostTransferButtons />
            <Link href='/dashboard/blog/new' className={buttonVariants()}>
              <Icons.add className='mr-2 h-4 w-4' /> {t.blog.addPost}
            </Link>
          </div>
        )
      }
    >
      <PostsTable />
    </PageContainer>
  );
}
