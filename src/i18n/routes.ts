import type { Locale } from './config';

export type Slug = Record<Locale, string>;

const slug = (vi: string, en: string): Slug => ({ vi, en });

/**
 * Single source of the public URLs: `/<locale>/<section>/<page>`.
 * Ids are shared by every language and by the menu labels in `locales`.
 * The order here is the order of the menu.
 */
export const SECTION_ROUTES = {
  about: {
    slug: slug('gioi-thieu', 'about'),
    // Managed in the dashboard, see `features/introduction`.
    pages: {}
  },
  members: {
    slug: slug('hoi-vien', 'members'),
    pages: {
      directory: slug('danh-ba-hoi-vien', 'directory'),
      branches: slug('mang-luoi-chi-hoi', 'branch-network'),
      benefits: slug('quyen-loi-hoi-vien', 'benefits'),
      join: slug('dang-ky-gia-nhap', 'join')
      // featured: slug('ho-so-hoi-vien-tieu-bieu', 'featured-members')
    }
  },
  news: {
    slug: slug('tin-tuc', 'news'),
    // The blog categories, see `features/blog`.
    pages: {}
  },
  science: {
    slug: slug('khoa-hoc-cong-nghe', 'science-and-technology'),
    pages: {
      // focusAreas: slug('linh-vuc-trong-tam', 'focus-areas'),
      projects: slug('danh-muc-de-tai', 'research-projects'),
      articles: slug('bao-cao-bai-viet-khcn', 'reports-and-articles'),
      council: slug('hoi-dong-khoa-hoc-chuyen-gia', 'council-and-experts')
    }
  },
  varieties: {
    slug: slug('tra-cuu-giong', 'varieties'),
    pages: {
      byName: slug('theo-ten-giong', 'by-name'),
      recognised: slug('cong-nhan-luu-hanh', 'recognised'),
      selfDeclared: slug('tu-cong-bo-luu-hanh', 'self-declared'),
      protected: slug('duoc-bao-ho', 'protected'),
      expired: slug('het-hieu-luc', 'expired')
    }
  },
  legal: {
    slug: slug('phap-luat', 'legal'),
    pages: {
      library: slug('kho-van-ban', 'document-library'),
      // newDocuments: slug('van-ban-moi-ban-hanh', 'new-documents'),
      selfDeclaration: slug('thu-tuc-tu-cong-bo-luu-hanh', 'self-declaration-procedure'),
      protection: slug('thu-tuc-bao-ho-giong', 'variety-protection-procedure')
    }
  },
  library: {
    slug: slug('tu-lieu', 'library'),
    pages: {
      photos: slug('thu-vien-anh', 'photos'),
      videos: slug('video-phong-su', 'videos'),
      publications: slug('ky-yeu-bao-cao-an-pham', 'publications')
    }
  },
  contact: {
    slug: slug('lien-he', 'contact'),
    pages: {}
  }
};

export const LOGIN_SLUG = slug('dang-nhap', 'login');

/** Asks for the mail with a link to a new password. */
export const FORGOT_PASSWORD_SLUG = slug('quen-mat-khau', 'forgot-password');

/** Where that link leads. The backend writes the Vietnamese URL in the mail. */
export const RESET_PASSWORD_SLUG = slug('dat-lai-mat-khau', 'reset-password');

/** The results of the search box in the header. */
export const SEARCH_SLUG = slug('tim-kiem', 'search');

/** The events are a page of the news section, which lists and shows them itself. */
export const EVENTS_PAGE_SLUG = slug('lich-su-kien', 'events');

type Sections = typeof SECTION_ROUTES;
export type SectionId = keyof Sections;
export type RouteId =
  | 'login'
  | SectionId
  | { [S in SectionId]: `${S}.${keyof Sections[S]['pages'] & string}` }[SectionId];

type SectionRoute = { slug: Slug; pages: Record<string, Slug> };

export const SECTION_IDS = Object.keys(SECTION_ROUTES) as SectionId[];

export function getSectionRoute(id: SectionId): SectionRoute {
  return SECTION_ROUTES[id];
}

/** The URL of a route in `locale`; without a route, the home page. */
export function localePath(locale: Locale, route?: RouteId) {
  if (!route) return `/${locale}`;
  if (route === 'login') return `/${locale}/${LOGIN_SLUG[locale]}`;

  const [sectionId, pageId] = route.split('.') as [SectionId, string?];
  const section = getSectionRoute(sectionId);
  const path = `/${locale}/${section.slug[locale]}`;

  return pageId ? `${path}/${section.pages[pageId][locale]}` : path;
}

export function forgotPasswordPath(locale: Locale) {
  return `/${locale}/${FORGOT_PASSWORD_SLUG[locale]}`;
}

export function searchPath(locale: Locale) {
  return `/${locale}/${SEARCH_SLUG[locale]}`;
}

/** The list of events in `locale`, or the page of one of them. */
export function eventsPath(locale: Locale, eventSlug?: string) {
  const path = `${localePath(locale, 'news')}/${EVENTS_PAGE_SLUG[locale]}`;
  return eventSlug ? `${path}/${eventSlug}` : path;
}

/**
 * The same page in another language, or that language's home page when there is none.
 * `dynamicPages` lists the pages that are not declared in `SECTION_ROUTES`.
 */
export function translatePath(
  pathname: string,
  from: Locale,
  to: Locale,
  dynamicPages: Partial<Record<SectionId, Slug[]>> = {}
) {
  const [, , sectionSlug, pageSlug, itemSlug] = pathname.split('/');
  if (sectionSlug === LOGIN_SLUG[from]) return localePath(to, 'login');
  if (sectionSlug === SEARCH_SLUG[from]) return searchPath(to);
  if (sectionSlug === FORGOT_PASSWORD_SLUG[from]) return forgotPasswordPath(to);

  const id = SECTION_IDS.find((item) => getSectionRoute(item).slug[from] === sectionSlug);
  if (!id) return localePath(to);
  const section = getSectionRoute(id);

  const path = `/${to}/${section.slug[to]}`;
  const pages = [...Object.values(section.pages), ...(dynamicPages[id] ?? [])];
  const page = pages.find((item) => item[from] === pageSlug);

  // The items under a page: the id of a member is the same in every language, and the page of an
  // event redirects from its slug in another language.
  if (page && itemSlug && (id === 'members' || id === 'news')) {
    return `${path}/${page[to]}/${itemSlug}`;
  }
  if (page) return `${path}/${page[to]}`;
  // A news article: its slug in `to` is unknown here, so the article page redirects to it.
  return id === 'news' && pageSlug ? `${path}/${pageSlug}` : path;
}
