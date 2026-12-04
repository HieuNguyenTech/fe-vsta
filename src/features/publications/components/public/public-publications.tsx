import Link from 'next/link';
import { Pager } from '@/components/pager/pager';
import { focusRing } from '@/features/landing/components/primitives';
import { GALLERY_PAGE_SIZE, GALLERY_PAGE_SIZES, paginate } from '@/features/gallery/pagination';
import { getDictionary } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { PUBLICATION_KINDS, type PublicationKind } from '../../kinds';
import { getPublicPublications } from '../../server';
import { PublicationCard, type PublicationLabels } from './publication-card';
import { SpecialPublication } from './special-publication';

export async function PublicPublications({
  emptyText,
  labels,
  allKinds,
  kindFilter,
  page: requestedPage,
  limit,
  kind,
  path
}: {
  emptyText: string;
  labels: PublicationLabels;
  /** Name of the filter that shows every kind. */
  allKinds: string;
  kindFilter: string;
  page: number;
  limit: number;
  /** Only the publications of this kind; all of them without it. */
  kind?: PublicationKind;
  /** Address of the list page, which the page links and detail addresses are built on. */
  path: string;
}) {
  const [all, { memberPage: t, contentPage }] = await Promise.all([
    getPublicPublications(),
    getDictionary()
  ]);
  if (all.length === 0) {
    return <p className='py-8 text-center text-sm text-vsta-fg-700'>{emptyText}</p>;
  }

  const matching = kind ? all.filter((item) => item.kind === kind) : all;
  // The special publications are shown as banners under the list, not as cards in it.
  const specials = matching.filter((item) => item.kind === 'special');
  const publications = matching.filter((item) => item.kind !== 'special');
  // Only the kinds that have a publication are offered as a filter.
  const present = PUBLICATION_KINDS.filter((item) => all.some((one) => one.kind === item));
  const { page, items } = paginate(publications, requestedPage, limit);
  const href = (target: number, size = limit, filter = kind) => {
    const query = new URLSearchParams();
    if (filter) query.set('kind', filter);
    if (size !== GALLERY_PAGE_SIZE) query.set('limit', String(size));
    if (target > 1) query.set('page', String(target));
    const text = query.toString();
    return text ? `${path}?${text}` : path;
  };

  return (
    <div className='flex flex-col gap-5'>
      {present.length > 1 && (
        <nav aria-label={kindFilter} className='flex flex-wrap gap-2'>
          {[undefined, ...present].map((item) => (
            <Link
              key={item ?? 'all'}
              href={href(1, limit, item)}
              aria-current={item === kind ? 'true' : undefined}
              className={cn(
                'rounded-full border px-4 py-1.5 text-[13px] font-semibold',
                item === kind
                  ? 'border-vsta-primary-700 bg-vsta-primary-700 text-white'
                  : 'border-vsta-bg-300 bg-vsta-bg-50 text-vsta-fg-900 hover:bg-vsta-bg-200',
                focusRing
              )}
            >
              {item ? labels.kinds[item] : allKinds}
            </Link>
          ))}
        </nav>
      )}
      {matching.length === 0 && (
        <p className='py-8 text-center text-sm text-vsta-fg-700'>{emptyText}</p>
      )}
      {publications.length > 0 && (
        <ul className='grid gap-4 lg:grid-cols-2'>
          {items.map((publication) => (
            <li key={publication.id}>
              <PublicationCard
                publication={publication}
                href={`${path}/${publication.slug}`}
                labels={labels}
              />
            </li>
          ))}
        </ul>
      )}
      {publications.length > 0 && (
        <Pager
          page={page}
          limit={limit}
          total={publications.length}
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
      )}
      {specials.map((publication) => (
        <SpecialPublication
          key={publication.id}
          publication={publication}
          href={`${path}/${publication.slug}`}
          labels={{
            ...labels,
            readBook: contentPage.publicationReadBook,
            viewContents: contentPage.publicationViewContents
          }}
        />
      ))}
    </div>
  );
}
