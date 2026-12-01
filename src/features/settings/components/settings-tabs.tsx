'use client';

import { useQuery } from '@tanstack/react-query';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { settingsQueries } from '../api/queries';
import { ContactSettingsForm } from './contact-settings-form';
import { MailSettingsForm } from './mail-settings-form';
import { SiteSettingsForm } from './site-settings-form';

const TABS = ['site', 'contact', 'mail'] as const;

export function SettingsTabs() {
  const { t } = useDashboardI18n();
  const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('site'));
  // The forms start from these values: a refetch must not replace what is being typed.
  const { data, error } = useQuery({ ...settingsQueries.detail(), refetchOnWindowFocus: false });

  if (error && !data) return <p role='alert'>{error.message}</p>;
  if (!data) return <Spinner className='mx-auto' />;

  return (
    <Tabs value={tab} onValueChange={(value) => void setTab(value)} className='max-w-3xl gap-6'>
      <TabsList>
        {TABS.map((value) => (
          <TabsTrigger key={value} value={value}>
            {t.settings.tabs[value]}
          </TabsTrigger>
        ))}
      </TabsList>
      {/* Kept mounted, so changing tabs does not lose what was typed. */}
      <TabsContent value='site' keepMounted>
        <SiteSettingsForm site={data.site} />
      </TabsContent>
      <TabsContent value='contact' keepMounted>
        <ContactSettingsForm contact={data.contact} />
      </TabsContent>
      <TabsContent value='mail' keepMounted>
        <MailSettingsForm mail={data.mail} />
      </TabsContent>
    </Tabs>
  );
}
