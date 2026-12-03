'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CategoriesTable } from '@/features/introduction/components/categories-table';
import { GalleryFormSheetTrigger } from '@/features/gallery/components/gallery-form-sheet';
import { CouncilPanel } from '@/features/council/components/council-panel';
import { ProceduresTable } from '@/features/procedures/components/procedures-table';
import { PublicationFormDialogTrigger } from '@/features/publications/components/publication-form-dialog';
import { PublicationList } from '@/features/publications/components/publication-list';
import { VideoFormSheetTrigger } from '@/features/videos/components/video-form-sheet';
import { VideoGrid } from '@/features/videos/components/video-grid';
import { GalleryGrid } from '@/features/gallery/components/gallery-grid';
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
        <TabsTrigger value='gallery'>{t.pageContent.sections.gallery}</TabsTrigger>
        <TabsTrigger value='videos'>{t.pageContent.sections.videos}</TabsTrigger>
        <TabsTrigger value='publications'>{t.pageContent.sections.publications}</TabsTrigger>
        <TabsTrigger value='procedures'>{t.pageContent.sections.procedures}</TabsTrigger>
        <TabsTrigger value='council'>{t.pageContent.sections.council}</TabsTrigger>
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
      <TabsContent value='gallery' className='flex flex-col gap-4 pt-2'>
        <div className='flex justify-end'>
          <GalleryFormSheetTrigger />
        </div>
        <GalleryGrid />
      </TabsContent>
      <TabsContent value='videos' className='flex flex-col gap-4 pt-2'>
        <div className='flex justify-end'>
          <VideoFormSheetTrigger />
        </div>
        <VideoGrid />
      </TabsContent>
      <TabsContent value='publications' className='flex flex-col gap-4 pt-2'>
        <div className='flex justify-end'>
          <PublicationFormDialogTrigger />
        </div>
        <PublicationList />
      </TabsContent>
      <TabsContent value='procedures' className='pt-2'>
        <ProceduresTable />
      </TabsContent>
      <TabsContent value='council' className='pt-2'>
        <CouncilPanel />
      </TabsContent>
    </Tabs>
  );
}
