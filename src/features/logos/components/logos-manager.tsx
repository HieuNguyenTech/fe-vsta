'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LogoFormSheetTrigger } from './logo-form-sheet';
import { LogosTable } from './logos-table';

export function LogosManager() {
  const { t } = useDashboardI18n();

  return (
    <Tabs defaultValue='carousel' className='space-y-4'>
      <TabsList>
        <TabsTrigger value='carousel'>{t.logos.tabCarousel}</TabsTrigger>
        <TabsTrigger value='link'>{t.logos.tabLink}</TabsTrigger>
      </TabsList>
      {(['carousel', 'link'] as const).map((kind) => (
        <TabsContent key={kind} value={kind} className='space-y-4'>
          <div className='flex justify-end'>
            <LogoFormSheetTrigger kind={kind} />
          </div>
          <LogosTable kind={kind} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
