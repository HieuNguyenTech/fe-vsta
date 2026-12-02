'use client';

import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LogoFormSheetTrigger } from '@/features/logos/components/logo-form-sheet';
import { LogosTable } from '@/features/logos/components/logos-table';
import { BannerFormSheetTrigger } from './banner-form-sheet';
import { BannersTable } from './banners-table';

export function BannersManager() {
  const { t } = useDashboardI18n();

  return (
    <Tabs defaultValue='hero' className='space-y-4'>
      <TabsList>
        <TabsTrigger value='hero'>{t.banners.heroTab}</TabsTrigger>
        <TabsTrigger value='logos'>{t.logos.tab}</TabsTrigger>
      </TabsList>
      <TabsContent value='hero' className='space-y-4'>
        <div className='flex justify-end'>
          <BannerFormSheetTrigger />
        </div>
        <BannersTable />
      </TabsContent>
      <TabsContent value='logos' className='space-y-4'>
        <div className='flex justify-end'>
          <LogoFormSheetTrigger />
        </div>
        <LogosTable />
      </TabsContent>
    </Tabs>
  );
}
