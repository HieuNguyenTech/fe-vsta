import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { CategoryPage } from '@/features/blog/components/public/category-page';
import { PostPage } from '@/features/blog/components/public/post-page';
import { PostFeed } from '@/features/blog/components/public/post-feed';
import {
  getNewsPages,
  getPublicCategories,
  getPublishedPost,
  getScienceArticlesCategory
} from '@/features/blog/server';
import { parseLimit, parsePage } from '@/features/gallery/pagination';
import { parseVideoType } from '@/features/videos/video-types';
import { PublicPublications } from '@/features/publications/components/public/public-publications';
import { parsePublicationKind } from '@/features/publications/kinds';
import { PublicLegalDocuments } from '@/features/legal-documents/components/public/legal-document-list';
import { LEGAL_DOCUMENT_TYPES } from '@/features/legal-documents/kinds';
import { PublicResearchProjects } from '@/features/research/components/public/research-list';
import { RESEARCH_PROJECT_STATUSES } from '@/features/research/kinds';
import { CouncilView } from '@/features/council/components/public/council-view';
import { getPublicCouncil } from '@/features/council/server';
import { ProcedureView } from '@/features/procedures/components/public/procedure-view';
import { getProcedureKey } from '@/features/procedures/keys';
import { getPublicProcedure } from '@/features/procedures/server';
import { PublicVideos } from '@/features/videos/components/public-videos';
import { PublicGallery } from '@/features/gallery/components/public-gallery';
import { EventListPage } from '@/features/events/components/public/event-list';
import { withEventsPage } from '@/features/events/menu';
import { getIntroductionCategories } from '@/features/introduction/server';
import { ContentPage } from '@/features/landing/components/content-page';
import { MembershipJoin } from '@/features/landing/components/membership-join';
import { BranchNetwork } from '@/features/branches/components/public/branch-network';
import { DIRECTORY_PAGE_SIZES } from '@/features/members/server';
import { MemberDirectory } from '@/features/members/components/public/member-directory';
import { CIRCULATION_FORMS, VALIDITIES } from '@/features/varieties/api/types';
import { VarietyLookup } from '@/features/varieties/components/public/variety-lookup';
import { LOOKUP_PAGE_SIZES } from '@/features/varieties/server';
import { RichContent } from '@/features/landing/components/rich-content';
import { findSection } from '@/features/landing/constants/navigation';
import { getContentPageKey } from '@/features/page-content/pages';
import { getPublicPageContent } from '@/features/page-content/server';
import { getSiteInfo } from '@/features/settings/server';
import { isLocale, LOCALES, type Locale } from '@/i18n/config';
import {
  EVENTS_PAGE_SLUG,
  eventsPath,
  getSectionRoute,
  localePath,
  SECTION_IDS
} from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';
import { SITE_NAME, shareMetadata } from '@/lib/seo';
import { siteUrl } from '@/lib/site-url';
import { breadcrumbData, JsonLd } from '@/components/json-ld';

export function generateStaticParams({ params }: { params: { locale: string } }) {
  const { locale } = params;
  if (!isLocale(locale)) return [];

  return SECTION_IDS.flatMap((id) => {
    const { slug, pages } = getSectionRoute(id);
    return Object.values(pages).map((page) => ({
      section: slug[locale],
      page: page[locale]
    }));
  });
}

type Params = PageProps<'/[locale]/[section]/[page]'>['params'];

async function findPage(params: Params) {
  const { section: sectionSlug, page: pageSlug } = await params;
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  // Only the "about" pages need the backend. A failure there is an error, not a missing page.
  const isAbout = sectionSlug === getSectionRoute('about').slug[locale];
  const categories = isAbout ? await getIntroductionCategories() : [];
  const section = findSection(t.common.menu, locale, sectionSlug, {
    about: isAbout ? categories : undefined
  });
  const page = section?.items?.find((item) => item.href === `${section.href}/${pageSlug}`);
  const category = categories.find((item) => item.slug[locale] === pageSlug);
  if (!section || !page) return null;

  // What the dashboard wrote: an "about" page, or the content of a fixed page.
  const key = getContentPageKey(section.id, page.pageId);
  const body = key ? await getPublicPageContent(key) : category;
  return { locale, section, page, body };
}

async function publicationLabels() {
  const { contentPage } = await getDictionary();
  return {
    kinds: contentPage.publicationKinds,
    pages: contentPage.publicationPages,
    readOnline: contentPage.publicationReadOnline,
    downloadPdf: contentPage.publicationDownloadPdf,
    viewDetail: contentPage.publicationViewDetail
  };
}

async function videoLabels() {
  const { contentPage } = await getDictionary();
  return {
    previous: contentPage.videoPrevious,
    next: contentPage.videoNext,
    close: contentPage.galleryClose,
    video: contentPage.videoWord,
    openLink: contentPage.videoOpenLink,
    types: contentPage.videoTypes,
    allTypes: contentPage.videoTypeAll,
    typeFilter: contentPage.videoTypeFilter
  };
}

async function galleryLabels() {
  const { contentPage } = await getDictionary();
  return {
    previous: contentPage.galleryPrevious,
    next: contentPage.galleryNext,
    close: contentPage.galleryClose,
    photo: contentPage.galleryPhoto
  };
}

/** `?page=` of a list: 1 for anything that is not a page number. */
const pageNumber = (value: string | string[] | undefined) =>
  Math.min(Math.max(Math.trunc(Number(value)) || 1, 1), 10000);

const pageSize = (value: string | string[] | undefined) => {
  const size = Number(Array.isArray(value) ? value[0] : value);
  return (DIRECTORY_PAGE_SIZES as readonly number[]).includes(size)
    ? size
    : DIRECTORY_PAGE_SIZES[0];
};

const searchText = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 100) || undefined;

const lookupPageSize = (value: string | string[] | undefined) => {
  const size = Number(Array.isArray(value) ? value[0] : value);
  return (LOOKUP_PAGE_SIZES as readonly number[]).includes(size) ? size : LOOKUP_PAGE_SIZES[0];
};

/** A value of a fixed list of choices, or undefined for anything else. */
const oneOf = <T extends string>(choices: readonly T[], value: string | string[] | undefined) => {
  const text = Array.isArray(value) ? value[0] : value;
  return choices.find((choice) => choice === text);
};

const mongoId = (value: string | string[] | undefined) => {
  const text = Array.isArray(value) ? value[0] : value;
  return text && /^[a-f\d]{24}$/i.test(text) ? text : undefined;
};

/** The news section, when the address is that of its list of events. */
async function findEventList(params: Params) {
  const { section: sectionSlug, page: slug } = await params;
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  if (sectionSlug !== getSectionRoute('news').slug[locale] || slug !== EVENTS_PAGE_SLUG[locale]) {
    return null;
  }
  const pages = withEventsPage(await getNewsPages());
  const section = findSection(t.common.menu, locale, sectionSlug, {
    news: pages
  });
  return section ? { section, title: t.eventPage.title } : null;
}

/**
 * The pages of the news section are the blog categories, and its articles live beside them.
 * A category takes precedence over an article.
 */
async function findBlogPage(params: Params) {
  const { section: sectionSlug, page: slug } = await params;
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  if (sectionSlug !== getSectionRoute('news').slug[locale]) return null;
  const categories = await getPublicCategories();
  const section = findSection(t.common.menu, locale, sectionSlug, {
    news: withEventsPage(categories)
  });
  if (!section) return null;

  const category = categories.find((item) => item.slug[locale] === slug);
  if (category) return { locale, section, category, post: null };
  const post = await getPublishedPost(locale, slug);
  return post ? { locale, section, category: null, post } : null;
}

/** The address of a category or article asked for with its slug in another language. */
async function findTranslatedPath(params: Params) {
  const { section: sectionSlug, page: slug } = await params;
  const locale = await getLocale();
  const { slug: newsSlug } = getSectionRoute('news');
  if (sectionSlug !== newsSlug[locale]) return null;
  if (LOCALES.some((other) => EVENTS_PAGE_SLUG[other] === slug)) return eventsPath(locale);

  const categories = await getPublicCategories();
  for (const other of LOCALES) {
    if (other === locale) continue;
    const target =
      categories.find((item) => item.slug[other] === slug) ?? (await getPublishedPost(other, slug));
    if (target) return `${localePath(locale, 'news')}/${target.slug[locale]}`;
  }
  return null;
}

export async function generateMetadata({
  params
}: PageProps<'/[locale]/[section]/[page]'>): Promise<Metadata> {
  const found = await findPage(params);
  if (found) {
    const { locale, page, body } = found;
    return shareMetadata({
      locale,
      title: page.label,
      description: body?.description[locale] || (await getSiteInfo()).description,
      path: page.href,
      image: body?.coverImageUrl
    });
  }

  const events = await findEventList(params);
  if (events) {
    const locale = await getLocale();
    return shareMetadata({
      locale,
      title: events.title,
      description: (await getSiteInfo()).description,
      path: eventsPath(locale),
      languagePath: (item) => eventsPath(item)
    });
  }

  const blog = await findBlogPage(params);
  if (!blog) return {};
  const { locale, category, post } = blog;
  if (category) {
    const path = (item: Locale) => `${localePath(item, 'news')}/${category.slug[item]}`;
    return shareMetadata({
      locale,
      title: category.name[locale],
      description: category.description[locale] || (await getSiteInfo()).description,
      path: path(locale),
      languagePath: path
    });
  }
  const href = (item: Locale) => `${localePath(item, 'news')}/${post.slug[item]}`;

  return shareMetadata({
    locale,
    title: post.seoTitle[locale] || post.title[locale],
    description: post.seoDescription[locale] || post.description[locale],
    path: href(locale),
    languagePath: href,
    image: post.seoImageUrl || post.featuredImageUrl || post.coverImageUrl,
    keywords: post.seoKeywords[locale],
    article: { publishedTime: post.createdAt, modifiedTime: post.updatedAt }
  });
}

export default async function MenuItemPage({
  params,
  searchParams
}: PageProps<'/[locale]/[section]/[page]'>) {
  const found = await findPage(params);
  if (!found) {
    const events = await findEventList(params);
    if (events) {
      return <EventListPage section={events.section} searchParams={await searchParams} />;
    }
    const blog = await findBlogPage(params);
    if (blog?.category) {
      return (
        <CategoryPage
          category={blog.category}
          section={blog.section}
          searchParams={await searchParams}
        />
      );
    }
    if (blog?.post) {
      const { post } = blog;
      const [locale, base, t] = await Promise.all([getLocale(), siteUrl(), getDictionary()]);
      const image = post.seoImageUrl || post.featuredImageUrl || post.coverImageUrl;
      return (
        <>
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: post.title[locale],
              description: post.seoDescription[locale] || post.description[locale],
              image: image ? new URL(image, base).href : undefined,
              datePublished: post.createdAt,
              dateModified: post.updatedAt,
              inLanguage: locale,
              mainEntityOfPage: new URL(`${localePath(locale, 'news')}/${post.slug[locale]}`, base)
                .href,
              publisher: { '@type': 'Organization', name: SITE_NAME }
            }}
          />
          <JsonLd
            data={breadcrumbData(base, [
              { name: t.common.menu.home.label, path: localePath(locale) },
              { name: blog.section.label, path: blog.section.href },
              { name: post.title[locale], path: `${blog.section.href}/${post.slug[locale]}` }
            ])}
          />
          <PostPage post={post} section={blog.section} />
        </>
      );
    }
    const translated = await findTranslatedPath(params);
    if (translated) redirect(translated);
    notFound();
  }

  const { locale, section, page, body } = found;
  const content = body?.content[locale];
  const isDirectory = section.id === 'members' && page.pageId === 'directory';
  const isLookup = section.id === 'varieties' && page.pageId === 'byName';
  const isGallery = section.id === 'library' && page.pageId === 'photos';
  const isVideos = section.id === 'library' && page.pageId === 'videos';
  const isPublications = section.id === 'library' && page.pageId === 'publications';
  const procedureKey = getProcedureKey(section.id, page.pageId);
  const procedure = procedureKey ? await getPublicProcedure(procedureKey) : null;
  const isCouncil = section.id === 'science' && page.pageId === 'council';
  const council = isCouncil ? await getPublicCouncil() : null;
  const isLegalLibrary = section.id === 'legal' && page.pageId === 'library';
  const isResearch = section.id === 'science' && page.pageId === 'projects';
  const isScienceArticles = section.id === 'science' && page.pageId === 'articles';
  // The page still shows when the backend cannot answer, without its posts.
  const scienceArticles = isScienceArticles
    ? await getScienceArticlesCategory().catch((error) => (console.error(error), null))
    : null;
  const memberText = isDirectory || isLookup ? (await getDictionary()).memberPage : undefined;
  const intro = isDirectory
    ? memberText?.directoryIntro
    : isLookup
      ? memberText?.lookup.intro
      : isGallery
        ? (await getDictionary()).contentPage.galleryIntro
        : isVideos
          ? (await getDictionary()).contentPage.videosIntro
          : isPublications
            ? (await getDictionary()).contentPage.publicationsIntro
            : isLegalLibrary
              ? (await getDictionary()).contentPage.legal.intro
              : scienceArticles
                ? scienceArticles.description[locale] || undefined
                : isResearch
                  ? (await getDictionary()).contentPage.research.intro
                  : procedure
                    ? procedure.description[locale] || procedure.description.vi || undefined
                    : council
                      ? council.description[locale] || council.description.vi || undefined
                      : undefined;

  return (
    <ContentPage
      section={section}
      page={page}
      intro={intro}
      standalone={isLookup}
      withoutMenu={isCouncil}
      article={
        body?.updatedAt
          ? {
              description: body.description[locale],
              updatedAt: body.updatedAt,
              cover: body.coverImageUrl
                ? {
                    url: body.coverImageUrl,
                    caption: body.coverCaption[locale]
                  }
                : undefined
            }
          : undefined
      }
    >
      {section.id === 'members' && page.pageId === 'directory' ? (
        <MemberDirectory
          page={pageNumber((await searchParams).page)}
          search={searchText((await searchParams).search)}
          limit={pageSize((await searchParams).limit)}
          branch={searchText((await searchParams).branch)}
        />
      ) : section.id === 'varieties' && page.pageId === 'byName' ? (
        <VarietyLookup
          page={pageNumber((await searchParams).page)}
          limit={lookupPageSize((await searchParams).limit)}
          search={searchText((await searchParams).search)}
          categoryId={mongoId((await searchParams).category)}
          form={oneOf(CIRCULATION_FORMS, (await searchParams).form)}
          validity={oneOf(VALIDITIES, (await searchParams).validity)}
        />
      ) : section.id === 'members' && page.pageId === 'branches' ? (
        <BranchNetwork />
      ) : section.id === 'library' && page.pageId === 'photos' ? (
        <PublicGallery
          emptyText={(await getDictionary()).contentPage.galleryEmpty}
          labels={await galleryLabels()}
          page={parsePage((await searchParams).page)}
          limit={parseLimit((await searchParams).limit)}
          path={localePath(locale, 'library.photos')}
        />
      ) : isVideos ? (
        <PublicVideos
          emptyText={(await getDictionary()).contentPage.videosEmpty}
          labels={await videoLabels()}
          page={parsePage((await searchParams).page)}
          limit={parseLimit((await searchParams).limit)}
          type={parseVideoType((await searchParams).type)}
          path={localePath(locale, 'library.videos')}
        />
      ) : isPublications ? (
        <PublicPublications
          emptyText={(await getDictionary()).contentPage.publicationsEmpty}
          labels={await publicationLabels()}
          allKinds={(await getDictionary()).contentPage.publicationKindAll}
          kindFilter={(await getDictionary()).contentPage.publicationKindFilter}
          page={parsePage((await searchParams).page)}
          limit={parseLimit((await searchParams).limit)}
          kind={parsePublicationKind((await searchParams).kind)}
          path={localePath(locale, 'library.publications')}
        />
      ) : isLegalLibrary ? (
        <PublicLegalDocuments
          page={parsePage((await searchParams).page)}
          limit={parseLimit((await searchParams).limit)}
          search={searchText((await searchParams).search)}
          type={oneOf(LEGAL_DOCUMENT_TYPES, (await searchParams).type)}
        />
      ) : isScienceArticles ? (
        scienceArticles ? (
          <PostFeed
            path={page.href}
            searchParams={await searchParams}
            category={scienceArticles}
            narrow
          />
        ) : (
          <p className='py-8 text-center text-sm text-vsta-fg-700'>
            {(await getDictionary()).blog.unavailable}
          </p>
        )
      ) : isResearch ? (
        <PublicResearchProjects
          page={parsePage((await searchParams).page)}
          limit={parseLimit((await searchParams).limit)}
          search={searchText((await searchParams).search)}
          status={oneOf(RESEARCH_PROJECT_STATUSES, (await searchParams).status)}
        />
      ) : isCouncil ? (
        council ? (
          <CouncilView page={council} />
        ) : (
          <p className='py-8 text-center text-sm text-vsta-fg-700'>
            {(await getDictionary()).contentPage.council.empty}
          </p>
        )
      ) : procedureKey ? (
        procedure ? (
          <ProcedureView page={procedure} />
        ) : (
          <p className='py-8 text-center text-sm text-vsta-fg-700'>
            {(await getDictionary()).contentPage.procedure.empty}
          </p>
        )
      ) : section.id === 'members' && page.pageId === 'join' ? (
        <MembershipJoin />
      ) : content ? (
        <RichContent content={content} />
      ) : undefined}
    </ContentPage>
  );
}
