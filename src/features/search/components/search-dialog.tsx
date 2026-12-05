'use client';

import { Dialog } from '@base-ui/react/dialog';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icons } from '@/components/icons';
import { buttonStyles, focusRing } from '@/features/landing/components/primitives';
import { beVietnamPro } from '@/features/landing/font';
import { useDebounce } from '@/hooks/use-debounce';
import { formatCount, interpolate } from '@/i18n/format';
import { useI18n } from '@/i18n/provider';
import { searchPath } from '@/i18n/routes';
import { cn } from '@/lib/utils';
import { searchMutations, searchQueries } from '../api/queries';
import type { QuickSearchGroup } from '../api/types';
import { SEARCH_GROUPS, type SearchGroup } from '../groups';
import { readRecentSearches, rememberSearch } from '../recent';

const itemClass =
  'flex cursor-pointer items-center gap-3 rounded-[8px] px-3 py-2 outline-none data-[selected=true]:bg-vsta-secondary-100';
const headingClass = 'text-xs/[1.4] font-bold tracking-[2px] text-vsta-primary-800 uppercase';

const GROUP_ICONS: Record<SearchGroup, keyof typeof Icons> = {
  varieties: 'sprout',
  legal: 'scale',
  news: 'post',
  events: 'calendar',
  members: 'teams',
  research: 'flask',
  publications: 'page'
};

const BADGE_TONES = {
  valid: 'border-vsta-primary-400 bg-vsta-primary-100 text-vsta-primary-900',
  notice: 'border-vsta-accent-500 bg-vsta-accent-500/25 text-vsta-fg-900',
  muted: 'border-vsta-bg-500 bg-vsta-bg-300 text-vsta-fg-900'
};

/**
 * Searches the website without leaving the page. `trigger` must be a button: a link would start
 * the loading bar of the app, which only ends when the address changes.
 */
export function SearchDialog({ trigger }: { trigger: React.ReactElement }) {
  const [open, setOpen] = useState(false);
  const { locale, t } = useI18n();

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger render={trigger} />
      <Dialog.Portal>
        <Dialog.Backdrop className='fixed inset-0 z-50 bg-vsta-primary-900/60 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0' />
        <Dialog.Popup
          // Portaled outside the page wrapper, so it states its own language.
          lang={locale}
          className={cn(
            'vsta-scope fixed top-4 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(820px,calc(100%-1.5rem))] -translate-x-1/2 flex-col overflow-hidden rounded-[12px] bg-vsta-bg-50 text-vsta-fg-950 shadow-2xl transition-opacity duration-200 outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 sm:top-[6vh] sm:max-h-[86vh]',
            beVietnamPro.variable
          )}
        >
          <Dialog.Title className='sr-only'>{t.common.searchPage.title}</Dialog.Title>
          {/* Mounted with the dialog, so every opening starts empty. */}
          <SearchPanel onClose={() => setOpen(false)} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SearchPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const text = t.common.searchPage;
  const [value, setValue] = useState('');
  const [scope, setScope] = useState<SearchGroup>();
  // Only ever mounted in the browser, so the storage can be read right away.
  const [recent] = useState(readRecentSearches);
  const query = value.normalize('NFC').trim();
  const search = useDebounce(query, 300);
  const { data, isError, isFetching } = useQuery({
    ...searchQueries.quick(search, locale, scope),
    enabled: search !== '',
    placeholderData: keepPreviousData
  });
  const pending = query !== search || isFetching;
  const popular = useQuery(searchQueries.popular());
  // Until visitors have searched enough, and when the list cannot be read: suggested terms.
  const popularTerms = popular.data?.length ? popular.data : text.popularTerms;
  const record = useMutation(searchMutations.record);
  // A group that failed stays, to say so: its matches are unknown, not absent.
  const groups = query ? (data?.filter((item) => item.results?.total !== 0) ?? []) : [];
  const total = groups.reduce((sum, item) => sum + (item.results?.total ?? 0), 0);

  const go = (href: string) => {
    if (query) rememberSearch(query);
    // The backend takes texts of this length, and keeps those its content has.
    if (query.length >= 2 && query.length <= 50) record.mutate(query);
    onClose();
    router.push(href);
  };

  const showAll = () => {
    if (!query) return;
    const params = new URLSearchParams({ q: query });
    if (scope) params.set('type', scope);
    go(`${searchPath(locale)}?${params}`);
  };

  const status = !query
    ? text.prompt
    : pending
      ? text.loading
      : isError
        ? text.failed
        : groups.length === 0
          ? interpolate(text.empty, { query })
          : '';

  return (
    <Command shouldFilter={false} label={text.inputLabel} className='flex min-h-0 flex-col'>
      <div className='flex items-center gap-2 border-b border-vsta-bg-300 p-3 sm:px-5 sm:py-4'>
        <div className='flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full border-2 border-vsta-primary-500 bg-vsta-bg-50 pr-1 pl-4'>
          <Icons.search aria-hidden className='size-4 shrink-0 text-vsta-fg-600' />
          <Command.Input
            autoFocus
            value={value}
            onValueChange={setValue}
            maxLength={100}
            placeholder={t.common.header.searchPlaceholder}
            className='min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-vsta-fg-600'
          />
          <select
            aria-label={text.scope}
            value={scope ?? ''}
            onChange={(event) =>
              setScope(SEARCH_GROUPS.find((item) => item === event.target.value))
            }
            // Its keys are its own: the list of results must not take them.
            onKeyDown={(event) => event.stopPropagation()}
            className={cn(
              'h-8 max-w-[130px] cursor-pointer appearance-none rounded-full bg-vsta-bg-200 px-3 text-center text-[13px] font-medium max-sm:hidden',
              focusRing
            )}
          >
            <option value=''>{text.all}</option>
            {SEARCH_GROUPS.map((item) => (
              <option key={item} value={item}>
                {text.groups[item]}
              </option>
            ))}
          </select>
          <button
            type='button'
            onClick={showAll}
            className={cn(buttonStyles({ variant: 'accent' }), 'h-9 shrink-0 rounded-full')}
          >
            {text.action}
          </button>
        </div>
        <Dialog.Close
          aria-label={text.close}
          className={cn(
            'flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-vsta-bg-100 hover:bg-vsta-bg-200',
            focusRing
          )}
        >
          <Icons.close className='size-4' />
        </Dialog.Close>
      </div>

      <div className='grid min-h-0 overflow-y-auto md:grid-cols-[minmax(0,1fr)_250px] md:overflow-hidden'>
        <div className='flex min-h-0 flex-col md:min-h-[340px] md:overflow-y-auto'>
          <p role='status' className='px-5 text-center text-sm text-vsta-fg-700 not-empty:py-4'>
            {status}
          </p>
          <Command.List className='px-2 pb-2'>
            {query && (
              // First, so that Enter shows every result until an arrow key picks one.
              <Command.Item value='all' onSelect={showAll} className='sr-only'>
                {interpolate(text.openPage, { query })}
              </Command.Item>
            )}
            {groups.map((item) => (
              <ResultGroup key={item.group} {...item} query={query} onOpen={go} />
            ))}
            {total > 0 && (
              <Command.Item
                value='more'
                onSelect={() => (scope ? go(groups[0].allHref) : showAll())}
                className={cn(itemClass, 'mt-2 gap-2 text-sm font-semibold text-vsta-primary-800')}
              >
                {scope
                  ? interpolate(text.viewAllIn, {
                      count: formatCount(total, locale),
                      group: text.groups[scope]
                    })
                  : interpolate(text.viewAll, { count: formatCount(total, locale) })}
                <Icons.arrowRight aria-hidden className='size-4' />
              </Command.Item>
            )}
          </Command.List>
        </div>

        <aside className='flex flex-col gap-5 border-vsta-bg-300 bg-vsta-bg-100 p-5 max-md:border-t md:overflow-y-auto md:border-l'>
          <section className='flex flex-col gap-3'>
            <h3 className={headingClass}>{text.popular}</h3>
            <ul className='flex flex-wrap gap-2'>
              {popularTerms.map((term) => (
                <li key={term}>
                  <button
                    type='button'
                    onClick={() => setValue(term)}
                    className={cn(
                      'cursor-pointer rounded-full border border-vsta-bg-400 bg-vsta-bg-50 px-3 py-1 text-[13px] hover:border-vsta-primary-500',
                      focusRing
                    )}
                  >
                    {term}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          {recent.length > 0 && (
            <section className='flex flex-col gap-2'>
              <h3 className={headingClass}>{text.recent}</h3>
              <ul className='flex flex-col'>
                {recent.map((term) => (
                  <li key={term}>
                    <button
                      type='button'
                      onClick={() => setValue(term)}
                      className={cn(
                        'w-full cursor-pointer truncate rounded-[4px] py-1.5 text-left text-sm hover:text-vsta-primary-700',
                        focusRing
                      )}
                    >
                      {term}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <p className='border-t border-vsta-bg-300 bg-vsta-bg-100 px-5 py-3 text-[13px] text-vsta-fg-700 max-md:hidden'>
        {text.footer}
      </p>
    </Command>
  );
}

function ResultGroup({
  group,
  results,
  query,
  onOpen
}: QuickSearchGroup & { query: string; onOpen: (href: string) => void }) {
  const { locale, t } = useI18n();
  const text = t.common.searchPage;
  const Icon = Icons[GROUP_ICONS[group]];

  return (
    <Command.Group
      heading={
        <span className='flex items-center justify-between gap-3 px-3 pt-3 pb-1'>
          <span className={headingClass}>{text.groups[group]}</span>
          {results && (
            <span className='text-[13px] text-vsta-fg-700'>
              {interpolate(text.count, { count: formatCount(results.total, locale) })}
            </span>
          )}
        </span>
      }
    >
      {!results && <p className='px-3 py-2 text-sm text-vsta-fg-700'>{text.failed}</p>}
      {results?.items.map((item) => (
        <Command.Item
          key={item.id}
          value={`${group}-${item.id}`}
          onSelect={() => onOpen(item.href)}
          className={itemClass}
        >
          <span className='flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-vsta-primary-100 text-vsta-primary-800'>
            <Icon aria-hidden className='size-5' />
          </span>
          <span className='flex min-w-0 flex-1 flex-col'>
            <span className='line-clamp-1 text-[15px]/[1.5] break-words'>
              <Highlight text={item.title} query={query} />
            </span>
            {item.meta && (
              <span className='line-clamp-1 text-[13px]/[1.5] break-words text-vsta-fg-700'>
                {item.meta}
              </span>
            )}
          </span>
          {item.badge && (
            <span
              className={cn(
                'shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium max-sm:hidden',
                BADGE_TONES[item.badge.tone]
              )}
            >
              {item.badge.label}
            </span>
          )}
        </Command.Item>
      ))}
    </Command.Group>
  );
}

/** The parts of `text` that match the search, in bold. */
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return text;
  const pattern = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'giu');
  // With a capturing group, the matches are the odd parts.
  return text
    .normalize('NFC')
    .split(pattern)
    .map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part));
}
