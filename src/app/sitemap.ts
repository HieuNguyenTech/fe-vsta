import type { MetadataRoute } from 'next';
import { getAboutPages } from '@/features/introduction/server';
import { getPublicBranches } from '@/features/branches/server';
import { getPublicCategories, getPublishedPosts } from '@/features/blog/server';
import { getEventsBetween } from '@/features/events/server';
import { getPublicLegalDocuments } from '@/features/legal-documents/server';
import { getMemberDirectory } from '@/features/members/server';
import { getPublicPublications } from '@/features/publications/server';
import { getPublicResearchProjects } from '@/features/research/server';
import { LOCALES, type Locale } from '@/i18n/config';
import { eventsPath, getSectionRoute, localePath, SECTION_IDS } from '@/i18n/routes';
import { siteUrl } from '@/lib/site-url';

// Read from the backend on each request, which may be unreachable while the site is built.
export const dynamic = 'force-dynamic';

type Entry = MetadataRoute.Sitemap[number];

/** One entry for a page, listing the same page in every language. */
function entry(
  base: URL,
  path: (locale: Locale) => string,
  lastModified?: string,
  priority?: number
): Entry[] {
  const languages = Object.fromEntries(
    LOCALES.map((locale) => [locale, new URL(path(locale), base).href])
  );
  return LOCALES.map((locale) => ({
    url: languages[locale],
    lastModified,
    priority,
    alternates: { languages }
  }));
}

/** Without the entries that cannot be read, so the sitemap still lists the rest. */
async function safe<T>(read: () => Promise<T[]>): Promise<T[]> {
  try {
    return await read();
  } catch (error) {
    console.error(error);
    return [];
  }
}

async function getAllPosts() {
  const posts = [];
  for (let page = 1; page <= 50; page++) {
    const { data, meta } = await getPublishedPosts({ page, limit: 50 });
    posts.push(...data);
    if (page >= meta.totalPages) break;
  }
  return posts;
}

async function getAllMembers() {
  const members = [];
  for (let page = 1; page <= 100; page++) {
    const { data, meta } = await getMemberDirectory(page, undefined, 48);
    members.push(...data);
    if (page >= meta.totalPages) break;
  }
  return members;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await siteUrl();
  const entries: Entry[] = [...entry(base, (locale) => localePath(locale), undefined, 1)];

  for (const id of SECTION_IDS) {
    const { pages } = getSectionRoute(id);
    entries.push(...entry(base, (locale) => localePath(locale, id), undefined, 0.8));
    for (const pageId of Object.keys(pages)) {
      const route = `${id}.${pageId}` as Parameters<typeof localePath>[1];
      entries.push(...entry(base, (locale) => localePath(locale, route), undefined, 0.7));
    }
  }

  for (const { slug } of await safe(async () => await getAboutPages())) {
    entries.push(
      ...entry(base, (locale) => `${localePath(locale, 'about')}/${slug[locale]}`, undefined, 0.6)
    );
  }

  entries.push(...entry(base, (locale) => eventsPath(locale), undefined, 0.6));
  for (const { slug } of await safe(getPublicCategories)) {
    entries.push(
      ...entry(base, (locale) => `${localePath(locale, 'news')}/${slug[locale]}`, undefined, 0.6)
    );
  }

  const posts = await safe(getAllPosts);
  for (const post of posts) {
    entries.push(
      ...entry(
        base,
        (locale) => `${localePath(locale, 'news')}/${post.slug[locale]}`,
        post.updatedAt,
        0.7
      )
    );
  }

  const events = await safe(() =>
    getEventsBetween('2000-01-01T00:00:00.000Z', '2100-01-01T00:00:00.000Z')
  );
  for (const event of events) {
    entries.push(
      ...entry(base, (locale) => eventsPath(locale, event.slug[locale]), event.updatedAt, 0.5)
    );
  }

  // Pages under a list, whose last part is the same in every language.
  const items = async (
    route: Parameters<typeof localePath>[1],
    ids: string[],
    priority: number
  ) => {
    for (const id of ids) {
      entries.push(
        ...entry(base, (locale) => `${localePath(locale, route)}/${id}`, undefined, priority)
      );
    }
  };
  await items(
    'legal.library',
    (await safe(getPublicLegalDocuments)).map((item) => item.slug),
    0.6
  );
  await items(
    'science.projects',
    (await safe(getPublicResearchProjects)).map((item) => item.slug),
    0.6
  );
  await items(
    'library.publications',
    (await safe(getPublicPublications)).map((item) => item.slug),
    0.6
  );
  await items(
    'members.branches',
    (await safe(getPublicBranches)).map((item) => item.id),
    0.5
  );
  await items(
    'members.directory',
    (await safe(getAllMembers)).map((item) => item.id),
    0.5
  );

  return entries;
}
