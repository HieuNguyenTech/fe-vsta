import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { CategoriesTable } from '@/features/blog/components/categories-table';
import { CategoryFormDialogTrigger } from '@/features/blog/components/category-form-dialog';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.blogCategories };
}

export default async function BlogCategoriesPage() {
  const access = await canAccess(PERMISSIONS.blogManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.blog.categoriesTitle}
      pageDescription={t.blog.categoriesDescription}
      pageHeaderAction={access && <CategoryFormDialogTrigger />}
    >
      <CategoriesTable />
    </PageContainer>
  );
}
