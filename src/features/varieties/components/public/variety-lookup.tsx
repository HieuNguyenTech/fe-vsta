import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Pager } from '@/components/pager/pager';
import { focusRing } from '@/features/landing/components/primitives';
import { interpolate } from '@/i18n/format';
import { localePath } from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { cn } from '@/lib/utils';
import { VarietyDetailButton } from './variety-detail-button';
import {
  CIRCULATION_FORMS,
  VALIDITIES,
  type CirculationForm,
  type Validity
} from '../../api/types';
import {
  getVarietyCategories,
  LOOKUP_PAGE_SIZES,
  searchVarieties,
  type LookupFilters
} from '../../server';

type Filters = Omit<LookupFilters, 'page' | 'limit'>;

/** Look up varieties by name, narrowed by crop group, circulation and validity. */
export async function VarietyLookup({
  page,
  limit,
  ...filters
}: Filters & { page: number; limit: number }) {
  const [locale, { memberPage: t }, categories, { data, meta }] = await Promise.all([
    getLocale(),
    getDictionary(),
    getVarietyCategories(),
    searchVarieties({ page, limit, ...filters })
  ]);
  const { search, categoryId, form, validity } = filters;
  const path = localePath(locale, 'varieties.byName');
  const l = t.lookup;

  const href = (next: Partial<Filters> & { page?: number; limit?: number }) => {
    const merged = { ...filters, ...next };
    const query = new URLSearchParams();
    if (merged.search) query.set('search', merged.search);
    if (merged.categoryId) query.set('category', merged.categoryId);
    if (merged.form) query.set('form', merged.form);
    if (merged.validity) query.set('validity', merged.validity);
    const size = next.limit ?? limit;
    if (size !== LOOKUP_PAGE_SIZES[0]) query.set('limit', String(size));
    if (next.page && next.page > 1) query.set('page', String(next.page));
    const text = query.toString();
    return text ? `${path}?${text}` : path;
  };
  const filtered = !!(search || categoryId || form || validity);

  return (
    <div className='grid items-start gap-6 lg:grid-cols-[240px_1fr]'>
      <aside className='flex flex-col gap-5 rounded-[10px] border border-vsta-bg-300 bg-vsta-bg-50 p-4'>
        <div className='flex items-center justify-between'>
          <h2 className='text-[15px] font-bold text-vsta-fg-950'>{l.filters}</h2>
          {filtered && (
            <Link
              href={path}
              className={cn(
                'rounded-[4px] text-[13px] font-semibold text-vsta-primary-700 hover:underline',
                focusRing
              )}
            >
              {l.clear}
            </Link>
          )}
        </div>
        <FilterGroup title={l.group}>
          <FilterOption active={!categoryId} href={href({ categoryId: undefined })} label={l.all} />
          {categories.map((category) => (
            <FilterOption
              key={category.id}
              active={categoryId === category.id}
              href={href({ categoryId: category.id })}
              label={category.name}
            />
          ))}
        </FilterGroup>
        <FilterGroup title={l.form}>
          <FilterOption radio active={!form} href={href({ form: undefined })} label={l.all} />
          {CIRCULATION_FORMS.map((item: CirculationForm) => (
            <FilterOption
              key={item}
              radio
              active={form === item}
              href={href({ form: item })}
              label={t.forms[item]}
            />
          ))}
        </FilterGroup>
        <FilterGroup title={l.status}>
          <FilterOption
            radio
            active={!validity}
            href={href({ validity: undefined })}
            label={l.all}
          />
          {VALIDITIES.map((item: Validity) => (
            <FilterOption
              key={item}
              radio
              active={validity === item}
              href={href({ validity: item })}
              label={t.validities[item]}
            />
          ))}
        </FilterGroup>
      </aside>

      <div className='flex min-w-0 flex-col gap-4'>
        <div className='rounded-[10px] border border-vsta-primary-200 bg-vsta-primary-50 p-4'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
            <div>
              <div className='flex items-center gap-2'>
                <Icons.externalLink aria-hidden className='size-4 text-vsta-primary-700' />
                <h2 className='text-sm font-bold text-vsta-fg-950'>
                  Tra cứu mở rộng trên CSDL ngành trồng trọt
                </h2>
              </div>
              <p className='mt-1 text-[13px] leading-5 text-vsta-fg-700'>
                Bạn đang ở cổng tra cứu của VSTA. Để xem dữ liệu công bố lưu hành hoặc bảo hộ chính
                thức, hãy chọn một liên kết bên dưới. Trang dữ liệu sẽ mở trong tab mới.
              </p>
            </div>
            <span className='shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-vsta-primary-700'>
              Cổng dữ liệu bên ngoài
            </span>
          </div>
          <div className='mt-3 flex flex-col gap-2 sm:flex-row'>
            <a
              href='https://csdltrongtrot.vnptgreen.vn/#/pages/circulating-breed'
              target='_blank'
              rel='noopener noreferrer'
              className={cn(
                'inline-flex items-center gap-2 whitespace-nowrap rounded-[6px] bg-vsta-primary-500 px-3 py-2 text-sm font-semibold text-white hover:bg-vsta-primary-600',
                focusRing
              )}
            >
              <span>Giống cây lưu hành</span>
              <Icons.externalLink aria-hidden className='size-3.5' />
            </a>
            <a
              href='https://csdltrongtrot.vnptgreen.vn/#/pages/protection-certificate'
              target='_blank'
              rel='noopener noreferrer'
              className={cn(
                'inline-flex items-center gap-2 whitespace-nowrap rounded-[6px] border border-vsta-primary-500 px-3 py-2 text-sm font-semibold text-vsta-primary-700 hover:bg-vsta-primary-50',
                focusRing
              )}
            >
              <span>Giống cây bảo hộ</span>
              <Icons.externalLink aria-hidden className='size-3.5' />
            </a>
          </div>
        </div>
        <form action={path} role='search' aria-label={l.searchLabel}>
          {categoryId && <input type='hidden' name='category' value={categoryId} />}
          {form && <input type='hidden' name='form' value={form} />}
          {validity && <input type='hidden' name='validity' value={validity} />}
          <div className='flex items-center gap-2 rounded-[8px] border border-vsta-primary-500 bg-vsta-bg-50 pl-3 focus-within:ring-2 focus-within:ring-vsta-primary-400/40'>
            <Icons.search aria-hidden className='size-4 shrink-0 text-vsta-fg-600' />
            <input
              type='search'
              name='search'
              defaultValue={search}
              maxLength={100}
              placeholder={l.searchPlaceholder}
              aria-label={l.searchLabel}
              className='h-11 min-w-0 flex-1 bg-transparent text-sm text-vsta-fg-950 outline-none placeholder:text-vsta-fg-600'
            />
            <button
              type='submit'
              className={cn(
                'm-1 h-9 rounded-[6px] bg-vsta-primary-500 px-4 text-sm font-semibold text-white hover:bg-vsta-primary-600',
                focusRing
              )}
            >
              {l.searchSubmit}
            </button>
          </div>
        </form>

        <p className='text-[13px] text-vsta-fg-800'>
          {search
            ? interpolate(l.foundFor, { count: meta.total, search })
            : interpolate(l.found, { count: meta.total })}
        </p>

        {!data.length ? (
          <p className='text-[15px] text-vsta-fg-700'>{l.empty}</p>
        ) : (
          <div className='overflow-x-auto rounded-[10px] border border-vsta-bg-300 bg-vsta-bg-50'>
            <table className='w-full min-w-[840px] text-left text-sm'>
              <thead className='bg-vsta-secondary-100 text-[13px] font-semibold text-vsta-fg-950'>
                <tr>
                  {[l.name, l.code, l.species, l.owner, l.year, l.status, t.viewDetails].map(
                    (title) => (
                      <th key={title} scope='col' className='px-4 py-3'>
                        {title}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody className='divide-y divide-vsta-bg-200'>
                {data.map((variety) => (
                  <tr key={variety.id}>
                    <th scope='row' className='px-4 py-4 font-bold text-vsta-fg-950'>
                      {variety.name}
                    </th>
                    <td className='px-4 py-4 font-medium text-vsta-primary-700'>{variety.code}</td>
                    <td className='px-4 py-4 text-vsta-fg-800'>{variety.species}</td>
                    <td className='px-4 py-4 text-vsta-fg-800'>{variety.ownerName}</td>
                    <td className='px-4 py-4 text-vsta-fg-800'>{variety.issuedOn?.slice(0, 4)}</td>
                    <td className='px-4 py-4'>
                      <span
                        className={cn(
                          'inline-flex rounded-full px-3 py-0.5 text-[13px] font-medium',
                          variety.validity === 'expired'
                            ? 'bg-vsta-bg-200 text-vsta-fg-700'
                            : 'bg-vsta-primary-100 text-vsta-primary-800'
                        )}
                      >
                        {variety.validity === 'expired'
                          ? t.validities.expired
                          : t.forms[variety.form]}
                      </span>
                    </td>
                    <td className='px-4 py-4'>
                      <VarietyDetailButton variety={variety} locale={locale} labels={t} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data.length > 0 && (
          <Pager
            page={page}
            limit={limit}
            total={meta.total}
            count={data.length}
            sizes={LOOKUP_PAGE_SIZES}
            pageHref={(target) => href({ page: target })}
            sizeHref={(size) => href({ limit: size })}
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
      </div>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className='flex flex-col gap-1 border-t border-vsta-bg-200 pt-4 first-of-type:border-t-0 first-of-type:pt-0'>
      <h3 className='mb-1 text-sm font-bold text-vsta-fg-950'>{title}</h3>
      {children}
    </div>
  );
}

/** A choice of a filter: a link, so the page needs no script to filter. */
function FilterOption({
  href,
  label,
  active,
  radio
}: {
  href: string;
  label: string;
  active: boolean;
  radio?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'flex items-center gap-2 rounded-[4px] py-1 text-sm text-vsta-fg-800 hover:text-vsta-primary-700',
        active && 'font-semibold text-vsta-fg-950',
        focusRing
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex size-4 shrink-0 items-center justify-center border',
          radio ? 'rounded-full' : 'rounded-[4px]',
          active ? 'border-vsta-primary-500 bg-vsta-primary-500' : 'border-vsta-bg-400 bg-white'
        )}
      >
        {active && (
          <span
            className={cn('bg-white', radio ? 'size-1.5 rounded-full' : 'size-1.5 rounded-[1px]')}
          />
        )}
      </span>
      {label}
    </Link>
  );
}
