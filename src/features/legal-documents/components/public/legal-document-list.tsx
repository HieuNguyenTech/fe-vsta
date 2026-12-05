import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Pager } from '@/components/pager/pager';
import { Badge, buttonStyles, focusRing } from '@/features/landing/components/primitives';
import { GALLERY_PAGE_SIZE, GALLERY_PAGE_SIZES, paginate } from '@/features/gallery/pagination';
import { getDictionary, getLocale } from '@/i18n/server';
import { localePath } from '@/i18n/routes';
import { foldText } from '@/lib/fold-text';
import { cn } from '@/lib/utils';
import { formatLegalDate } from '../../format';
import { LEGAL_DOCUMENT_TYPES, type LegalDocumentType } from '../../kinds';
import { getPublicLegalDocuments } from '../../server';

/** The public list of the legal documents, with a search box and a filter by type. */
export async function PublicLegalDocuments({
  page: requestedPage,
  limit,
  search,
  type
}: {
  page: number;
  limit: number;
  search?: string;
  type?: LegalDocumentType;
}) {
  const [all, locale, dictionary] = await Promise.all([
    getPublicLegalDocuments(),
    getLocale(),
    getDictionary()
  ]);
  const t = dictionary.contentPage.legal;
  const pager = dictionary.memberPage;
  const path = localePath(locale, 'legal.library');

  const needle = search && foldText(search);
  const documents = all.filter(
    (item) =>
      (!type || item.type === type) &&
      (!needle || foldText(`${item.title} ${item.number}`).includes(needle))
  );
  // Only the types that have a document are offered as a filter.
  const present = LEGAL_DOCUMENT_TYPES.filter((item) => all.some((one) => one.type === item));
  const { page, items } = paginate(documents, requestedPage, limit);

  const href = (target: number, size = limit, filter = type) => {
    const query = new URLSearchParams();
    if (search) query.set('search', search);
    if (filter) query.set('type', filter);
    if (size !== GALLERY_PAGE_SIZE) query.set('limit', String(size));
    if (target > 1) query.set('page', String(target));
    const text = query.toString();
    return text ? `${path}?${text}` : path;
  };

  return (
    <div className='flex flex-col gap-5'>
      <form action={path} role='search' className='flex gap-2'>
        {type && <input type='hidden' name='type' value={type} />}
        <input
          type='search'
          name='search'
          defaultValue={search}
          maxLength={100}
          aria-label={t.search}
          placeholder={t.searchPlaceholder}
          className={cn(
            'h-10 min-w-0 flex-1 rounded-[6px] border border-vsta-bg-300 bg-vsta-bg-50 px-3 text-sm',
            focusRing
          )}
        />
        <button type='submit' className={buttonStyles()}>
          {t.search}
        </button>
      </form>

      {present.length > 1 && (
        <nav aria-label={t.typeFilter} className='flex flex-wrap gap-2'>
          {[undefined, ...present].map((item) => (
            <Link
              key={item ?? 'all'}
              href={href(1, limit, item)}
              aria-current={item === type ? 'true' : undefined}
              className={cn(
                'rounded-full border px-4 py-1.5 text-[13px] font-semibold',
                item === type
                  ? 'border-vsta-primary-700 bg-vsta-primary-700 text-white'
                  : 'border-vsta-bg-300 bg-vsta-bg-50 text-vsta-fg-900 hover:bg-vsta-bg-200',
                focusRing
              )}
            >
              {item ? t.types[item] : t.allTypes}
            </Link>
          ))}
        </nav>
      )}

      {documents.length === 0 ? (
        <p className='py-8 text-center text-sm text-vsta-fg-700'>{t.empty}</p>
      ) : (
        <ul className='flex flex-col gap-3'>
          {items.map((item) => (
            <li
              key={item.id}
              className='flex flex-col gap-3 rounded-[8px] border border-vsta-bg-300 bg-vsta-bg-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 lg:p-5'
            >
              <div className='flex min-w-0 flex-col gap-2'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge variant='valid'>{t.types[item.type]}</Badge>
                  <Badge variant={item.status === 'effective' ? 'valid' : 'expired'}>
                    {t.statuses[item.status]}
                  </Badge>
                </div>
                <h3 className='text-base/[1.4] font-bold text-vsta-fg-950'>
                  <Link
                    href={`${path}/${item.slug}`}
                    className={cn('rounded-[4px] hover:underline', focusRing)}
                  >
                    {item.title}
                  </Link>
                </h3>
                <p className='text-[13px]/[1.5] text-vsta-fg-700'>
                  {[
                    item.number && `${t.number} ${item.number}`,
                    item.issuer,
                    item.issuedDate && `${t.issuedDate} ${formatLegalDate(item.issuedDate)}`
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <Link
                href={`${path}/${item.slug}`}
                aria-label={`${t.viewDetail}: ${item.title}`}
                className={cn(buttonStyles({ variant: 'link' }), 'w-fit shrink-0')}
              >
                {t.viewDetail}
                <Icons.arrowRight aria-hidden className='size-4' />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {documents.length > 0 && (
        <Pager
          page={page}
          limit={limit}
          total={documents.length}
          count={items.length}
          sizes={GALLERY_PAGE_SIZES}
          pageHref={href}
          sizeHref={(size) => href(1, size)}
          labels={{
            pagination: pager.pagination,
            pageSize: pager.pageSizeLabel,
            perPage: pager.perPage,
            range: pager.range,
            previous: pager.previous,
            next: pager.next,
            pageOf: pager.pageOf
          }}
        />
      )}
    </div>
  );
}
