import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { ContactsTabs } from '@/features/contacts/components/contacts-tabs';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.contacts };
}

export default async function ContactsPage() {
  const access = await canAccess(PERMISSIONS.contactRead);
  const t = await getDashboardDictionary();
  return (
    <PageContainer
      access={access}
      pageTitle={t.contacts.title}
      pageDescription={t.contacts.description}
    >
      <ContactsTabs />
    </PageContainer>
  );
}
