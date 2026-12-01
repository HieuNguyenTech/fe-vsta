import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { EventCategoriesTable } from '@/features/events/components/categories-table';
import { EventCategoryFormDialogTrigger } from '@/features/events/components/category-form-dialog';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.eventCategories };
}

export default async function EventCategoriesPage() {
  const access = await canAccess(PERMISSIONS.eventManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.events.categoriesTitle}
      pageDescription={t.events.categoriesDescription}
      pageHeaderAction={access && <EventCategoryFormDialogTrigger />}
    >
      <EventCategoriesTable />
    </PageContainer>
  );
}
