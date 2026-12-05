import { getDashboardDictionary } from '@/i18n/dashboard/server';
import PageContainer from '@/components/layout/page-container';
import { StatCards, StatCardsSkeleton } from '@/features/overview/components/stat-cards';
import React, { Suspense } from 'react';

export default async function OverViewLayout({
  sales,
  pie_stats,
  bar_stats,
  area_stats
}: {
  sales: React.ReactNode;
  pie_stats: React.ReactNode;
  bar_stats: React.ReactNode;
  area_stats: React.ReactNode;
}) {
  const { overview: t } = await getDashboardDictionary();

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4'>
        <div className='flex items-center justify-between'>
          <h2 className='text-2xl font-bold tracking-tight'>{t.welcome}</h2>
        </div>

        <Suspense fallback={<StatCardsSkeleton />}>
          <StatCards />
        </Suspense>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7'>
          {/* A slot the user may not read renders nothing. */}
          <div className='col-span-4 empty:hidden'>{area_stats}</div>
          <div className='col-span-4 empty:hidden md:col-span-3'>{sales}</div>
          <div className='col-span-4 empty:hidden'>{bar_stats}</div>
          <div className='col-span-4 min-h-0 empty:hidden md:col-span-3'>{pie_stats}</div>
        </div>
      </div>
    </PageContainer>
  );
}
