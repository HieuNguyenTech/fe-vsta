// Server only: what the search box of the website looks through.
import { backendFetch } from '@/features/auth/server/backend';
import { getPublicCategories, getPublishedPosts } from '@/features/blog/server';
import { searchEvents } from '@/features/events/server';
import { formatLegalDate } from '@/features/legal-documents/format';
import type { LegalDocument } from '@/features/legal-documents/api/types';
import { getMemberDirectory } from '@/features/members/server';
import type { Publication } from '@/features/publications/api/types';
import type { ResearchProject } from '@/features/research/api/types';
import { searchVarieties } from '@/features/varieties/server';
import type { Dictionary, Locale } from '@/i18n/config';
import { formatDate } from '@/i18n/format';
import { eventsPath, localePath } from '@/i18n/routes';
import type { PaginatedResponse } from '@/lib/api-client';
import { SEARCH_GROUPS, type SearchGroup } from './groups';

export { SEARCH_GROUPS, type SearchGroup };

export type SearchResult = {
  id: string;
  title: string;
  href: string;
  meta?: string;
  description?: string;
  badge?: { label: string; tone: 'valid' | 'notice' | 'muted' };
};

export type SearchResults = { total: number; items: SearchResult[] };

type Query = {
  search: string;
  locale: Locale;
  /** Of `locale`, for the labels of the badges. */
  t: Dictionary;
  page: number;
  limit: number;
};

const join = (...parts: (string | number | null | undefined)[]) =>
  parts.filter(Boolean).join(' · ');

/** One page of the matches of a list the backend searches. */
async function searchList<T>(path: string, { search, page, limit }: Query) {
  const params = new URLSearchParams({ search, page: String(page), limit: String(limit) });
  const response = await backendFetch(`${path}?${params}`);
  if (!response.ok) throw new Error(`Cannot search ${path} (${response.status})`);
  return (await response.json()) as PaginatedResponse<T>;
}

const SOURCES: Record<SearchGroup, (query: Query) => Promise<SearchResults>> = {
  async varieties({ search, locale, t, page, limit }) {
    const { data, meta } = await searchVarieties({ search, page, limit });
    const path = localePath(locale, 'varieties.byName');
    return {
      total: meta.total,
      items: data.map((item) => ({
        id: item.id,
        title: item.name,
        // A variety has no page of its own: the lookup shows its details.
        href: `${path}?${new URLSearchParams({ search: item.name })}`,
        meta: join(item.species, item.ownerName, item.issuedOn?.slice(0, 4)),
        badge:
          item.validity === 'expired'
            ? { label: t.memberPage.validities.expired, tone: 'muted' as const }
            : {
                label: t.memberPage.forms[item.form],
                tone: item.form === 'self_declared' ? ('notice' as const) : ('valid' as const)
              }
      }))
    };
  },

  async news({ search, locale, page, limit }) {
    const [{ data, meta }, categories] = await Promise.all([
      getPublishedPosts({ search, page, limit }),
      // Only a label: the results are shown without it when it cannot be read.
      getPublicCategories().catch(() => [])
    ]);
    return {
      total: meta.total,
      items: data.map((item) => ({
        id: item.id,
        title: item.title[locale],
        href: `${localePath(locale, 'news')}/${item.slug[locale]}`,
        meta: join(
          formatDate(item.createdAt, locale),
          categories.find((category) => category.id === item.categoryId)?.name[locale]
        ),
        description: item.description[locale]
      }))
    };
  },

  async events({ search, locale, page, limit }) {
    const { data, meta } = await searchEvents({ search, page, limit });
    return {
      total: meta.total,
      items: data.map((item) => ({
        id: item.id,
        title: item.title[locale],
        href: eventsPath(locale, item.slug[locale]),
        meta: join(formatDate(item.startAt, locale), item.city[locale] || item.venue[locale]),
        description: item.description[locale]
      }))
    };
  },

  async legal(query) {
    const { data, meta } = await searchList<LegalDocument>('/legal/documents/search', query);
    const path = localePath(query.locale, 'legal.library');
    const t = query.t.contentPage.legal;
    return {
      total: meta.total,
      items: data.map((item) => ({
        id: item.id,
        title: item.title,
        href: `${path}/${item.slug}`,
        meta: join(
          t.types[item.type],
          item.number,
          item.issuer,
          item.issuedDate && formatLegalDate(item.issuedDate)
        ),
        badge: {
          label: t.statuses[item.status],
          tone: item.status === 'effective' ? ('valid' as const) : ('muted' as const)
        }
      }))
    };
  },

  async members({ search, locale, page, limit }) {
    const { data, meta } = await getMemberDirectory(page, search, limit);
    const path = localePath(locale, 'members.directory');
    return {
      total: meta.total,
      items: data.map((item) => ({
        id: item.id,
        title: item.name,
        href: `${path}/${item.id}`,
        meta: join(item.province, item.activity?.[locale])
      }))
    };
  },

  async research(query) {
    const { data, meta } = await searchList<ResearchProject>('/research/projects/search', query);
    const { locale } = query;
    const path = localePath(locale, 'science.projects');
    return {
      total: meta.total,
      items: data.map((item) => ({
        id: item.id,
        title: item.title[locale] || item.title.vi,
        href: `${path}/${item.slug}`,
        meta: join(item.code, item.leader, item.hostOrganization[locale])
      }))
    };
  },

  async publications(query) {
    const { data, meta } = await searchList<Publication>('/association/publications/search', query);
    const path = localePath(query.locale, 'library.publications');
    return {
      total: meta.total,
      items: data.map((item) => ({
        id: item.id,
        title: item.title,
        href: `${path}/${item.slug}`,
        meta: join(item.year),
        description: item.description
      }))
    };
  }
};

/** `null` when this part cannot be read, so one failing part does not take the others down. */
export async function searchGroup(group: SearchGroup, query: Query) {
  try {
    return await SOURCES[group](query);
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** The page of the website that already lists every match of a group, when there is one. */
export function listPath(group: SearchGroup, locale: Locale, search: string) {
  const routes = {
    varieties: 'varieties.byName',
    legal: 'legal.library',
    members: 'members.directory',
    research: 'science.projects'
  } as const;
  if (!(group in routes)) return null;
  const route = routes[group as keyof typeof routes];
  return `${localePath(locale, route)}?${new URLSearchParams({ search })}`;
}
