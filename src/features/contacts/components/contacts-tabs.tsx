'use client';

import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { CONTACT_STATUSES } from '../api/types';
import { ContactsTable } from './contacts-table';
import { SubscribersTable } from './subscribers-table';

const TABS = ['requests', 'newsletter'] as const;

export function ContactsTabs() {
  const { t } = useDashboardI18n();
  const [{ tab }, setParams] = useQueryStates({
    tab: parseAsStringLiteral(TABS).withDefault('requests'),
    page: parseAsInteger,
    search: parseAsString,
    status: parseAsStringLiteral(CONTACT_STATUSES)
  });

  return (
    <Tabs
      value={tab}
      // Each tab has its own list: its page and filters do not carry over.
      onValueChange={(value) =>
        void setParams({
          tab: value as (typeof TABS)[number],
          page: null,
          search: null,
          status: null
        })
      }
      className='flex flex-1 flex-col'
    >
      <TabsList>
        <TabsTrigger value='requests'>{t.contacts.tabs.requests}</TabsTrigger>
        <TabsTrigger value='newsletter'>{t.contacts.tabs.newsletter}</TabsTrigger>
      </TabsList>
      <TabsContent value='requests' className='flex flex-col pt-2'>
        <ContactsTable />
      </TabsContent>
      <TabsContent value='newsletter' className='flex flex-col pt-2'>
        <SubscribersTable />
      </TabsContent>
    </Tabs>
  );
}
