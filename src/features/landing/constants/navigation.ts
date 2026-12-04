import type { Dictionary, Locale } from '@/i18n/config';
import { getSectionRoute, localePath, SECTION_IDS, type SectionId, type Slug } from '@/i18n/routes';

/** Placeholder for destinations that have no page yet (articles, documents, social profiles). */
export const NO_PAGE = '#';

export type MenuPage = {
  /** Page id from `i18n/routes`. Absent on sections and on pages that come from the backend. */
  pageId?: string;
  label: string;
  href: string;
};

/** A menu page managed in the dashboard. */
export type BackendPage = {
  name: Record<Locale, string>;
  slug: Slug;
};

/**
 * The sections whose pages come from the backend, in menu order: the "about" pages and the blog
 * categories of the news section.
 */
export type MenuPages = Partial<Record<SectionId, BackendPage[]>>;

export type MenuGroup = MenuPage & {
  /** Absent on the home entry. */
  id?: SectionId;
  /** The mobile menu spells some groups out in full. */
  mobileLabel?: string;
  items?: MenuPage[];
};

type MenuText = Dictionary['common']['menu'];

type SectionText = {
  label: string;
  mobileLabel?: string;
  pages?: Record<string, string>;
};

/**
 * URLs come from `i18n/routes`, labels from `i18n/locales`. The pages in `backend` are the
 * exception: both come from there.
 */
function toGroup(id: SectionId, text: MenuText, locale: Locale, backend: MenuPages): MenuGroup {
  const { label, mobileLabel, pages: pageLabels = {} }: SectionText = text[id];
  const href = localePath(locale, id);
  const pages =
    backend[id]?.map((page) => ({
      label: page.name[locale],
      slug: page.slug
    })) ??
    Object.entries(getSectionRoute(id).pages).map(([pageId, slug]) => ({
      pageId,
      label: pageLabels[pageId],
      slug
    }));
  const items = pages.map(({ slug, ...page }) => ({
    ...page,
    href: `${href}/${slug[locale]}`
  }));

  return {
    id,
    label,
    mobileLabel,
    href,
    items: items.length ? items : undefined
  };
}

/** The whole menu, home included, in the language of `text`. */
export function getMenu(text: MenuText, locale: Locale, backend: MenuPages): MenuGroup[] {
  return [
    { label: text.home.label, href: localePath(locale) },
    ...SECTION_IDS.map((id) => {
      const group = toGroup(id, text, locale, backend);
      // The variety lookup is one page in the menu; its other pages are filters of it.
      return id === 'varieties'
        ? {
            ...group,
            href: localePath(locale, 'varieties.byName'),
            items: undefined
          }
        : group;
    })
  ];
}

export function findSection(text: MenuText, locale: Locale, slug: string, backend: MenuPages) {
  const id = SECTION_IDS.find((item) => getSectionRoute(item).slug[locale] === slug);
  return id && toGroup(id, text, locale, backend);
}

export function isActivePath(pathname: string, href: string) {
  if (pathname === href) return true;
  // `/vi` and `/en` are home pages: every path starts with them.
  const isHome = href.lastIndexOf('/') === 0;
  return !isHome && pathname.startsWith(`${href}/`);
}
