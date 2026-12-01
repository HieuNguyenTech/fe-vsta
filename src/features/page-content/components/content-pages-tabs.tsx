'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CategoriesTable } from '@/features/introduction/components/categories-table';
import { CategoryFormDialogTrigger } from '@/features/introduction/components/category-form-dialog';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { CONTENT_PAGES } from '../pages';
import { SectionPagesTable } from './section-pages-table';

/** One tab for each section of the website that has pages written here. */
export function ContentPagesTabs() {
  const { t } = useDashboardI18n();
  const memberPages = CONTENT_PAGES.filter((key) => key.startsWith('members.'));

  return (
    <Tabs defaultValue='about'>
      <TabsList>
        <TabsTrigger value='about'>{t.pageContent.sections.about}</TabsTrigger>
        <TabsTrigger value='members'>{t.pageContent.sections.members}</TabsTrigger>
      </TabsList>
      <TabsContent value='about' className='flex flex-col gap-4 pt-2'>
        <div className='flex justify-end'>
          <CategoryFormDialogTrigger />
        </div>
        <CategoriesTable />
      </TabsContent>
      <TabsContent value='members' className='pt-2'>
        <SectionPagesTable pageKeys={memberPages} />
      </TabsContent>
    </Tabs>
  );
}
