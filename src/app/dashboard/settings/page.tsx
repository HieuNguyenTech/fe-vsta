import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { SettingsTabs } from '@/features/settings/components/settings-tabs';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.settings };
}

export default async function SettingsPage() {
  const access = await canAccess(PERMISSIONS.settingsManage);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.settings.title}
      pageDescription={t.settings.description}
    >
      <SettingsTabs />
    </PageContainer>
  );
}
