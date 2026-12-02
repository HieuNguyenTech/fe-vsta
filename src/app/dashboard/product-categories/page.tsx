import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { ProductCategoriesTable } from '@/features/product-categories/components/product-categories-table';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.productCategories };
}

export default async function ProductCategoriesPage() {
  const access = await canAccess(PERMISSIONS.productRead);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.productCategories.title}
      pageDescription={t.productCategories.description}
    >
      <ProductCategoriesTable />
    </PageContainer>
  );
}
