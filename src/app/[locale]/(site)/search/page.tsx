import type { Metadata } from 'next';
import { BreadcrumbBar } from '@/features/landing/components/content-page';
import { containerClass } from '@/features/landing/components/primitives';
import { SEARCH_PAGE_SIZES, SearchResults } from '@/features/search/components/search-results';
import { SEARCH_GROUPS } from '@/features/search/server';
import { getDictionary } from '@/i18n/server';
import { cn } from '@/lib/utils';

export async function generateMetadata(): Promise<Metadata> {
  const { common } = await getDictionary();
  // Result pages are not for search engines.
  return { title: common.searchPage.title, robots: { index: false } };
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function SearchPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, t] = await Promise.all([searchParams, getDictionary()]);
  const title = t.common.searchPage.title;
  const size = Number(first(params.limit));

  return (
    <>
      <BreadcrumbBar title={title} />
      <div className={cn(containerClass, 'flex flex-col gap-6 py-6 lg:py-12')}>
        <h1 className='text-2xl/[1.3] font-bold text-vsta-fg-950 lg:text-[32px]/[1.3]'>{title}</h1>
        <SearchResults
          query={first(params.q)?.normalize('NFC').trim().slice(0, 100) ?? ''}
          group={SEARCH_GROUPS.find((item) => item === first(params.type))}
          page={Math.min(Math.max(Math.trunc(Number(first(params.page))) || 1, 1), 10000)}
          limit={SEARCH_PAGE_SIZES.find((item) => item === size) ?? SEARCH_PAGE_SIZES[0]}
        />
      </div>
    </>
  );
}
