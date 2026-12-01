import { ContentPage } from '@/features/landing/components/content-page';
import type { MenuGroup } from '@/features/landing/constants/navigation';
import { getLocale } from '@/i18n/server';
import type { BlogCategory } from '../../api/types';
import { PostFeed, type FeedSearchParams } from './post-feed';

/** The page of one category, listing its published posts. */
export async function CategoryPage({
  category,
  section,
  searchParams
}: {
  category: BlogCategory;
  section: MenuGroup;
  searchParams: FeedSearchParams;
}) {
  const locale = await getLocale();
  const href = `${section.href}/${category.slug[locale]}`;
  const description = category.description[locale];

  return (
    <ContentPage section={section} page={{ label: category.name[locale], href }}>
      {description && (
        <p className='text-[17px]/[1.65] break-words text-vsta-fg-950'>{description}</p>
      )}
      <PostFeed path={href} searchParams={searchParams} category={category} narrow />
    </ContentPage>
  );
}
