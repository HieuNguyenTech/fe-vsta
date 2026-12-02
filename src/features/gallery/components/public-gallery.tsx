import { Pager } from '@/components/pager/pager';
import { getDictionary } from '@/i18n/server';
import { GALLERY_PAGE_SIZE, GALLERY_PAGE_SIZES, paginate } from '../pagination';
import { getPublicGallery } from '../server';
import { GalleryLightbox, type GalleryLabels } from './gallery-lightbox';

export async function PublicGallery({
  emptyText,
  labels,
  page: requestedPage,
  limit,
  path
}: {
  emptyText: string;
  labels: GalleryLabels;
  page: number;
  limit: number;
  /** Address of the gallery page, which the page links are built on. */
  path: string;
}) {
  const [images, { memberPage: t }] = await Promise.all([getPublicGallery(), getDictionary()]);
  if (images.length === 0) {
    return <p className='text-muted-foreground py-8 text-center text-sm'>{emptyText}</p>;
  }

  const { page, items } = paginate(images, requestedPage, limit);
  const href = (target: number, size = limit) => {
    const query = new URLSearchParams();
    if (size !== GALLERY_PAGE_SIZE) query.set('limit', String(size));
    if (target > 1) query.set('page', String(target));
    const text = query.toString();
    return text ? `${path}?${text}` : path;
  };

  return (
    <div className='flex flex-col gap-5'>
      <GalleryLightbox images={items} labels={labels} />
      <Pager
        page={page}
        limit={limit}
        total={images.length}
        count={items.length}
        sizes={GALLERY_PAGE_SIZES}
        pageHref={href}
        sizeHref={(size) => href(1, size)}
        labels={{
          pagination: t.pagination,
          pageSize: t.pageSizeLabel,
          perPage: t.perPage,
          range: t.range,
          previous: t.previous,
          next: t.next,
          pageOf: t.pageOf
        }}
      />
    </div>
  );
}
