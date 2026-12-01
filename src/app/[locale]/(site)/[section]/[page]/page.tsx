import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { CategoryPage } from '@/features/blog/components/public/category-page';
import { PostPage } from '@/features/blog/components/public/post-page';
import { getNewsPages, getPublicCategories, getPublishedPost } from '@/features/blog/server';
import { EventListPage } from '@/features/events/components/public/event-list';
import { withEventsPage } from '@/features/events/menu';
import { getIntroductionCategories } from '@/features/introduction/server';
import { ContentPage } from '@/features/landing/components/content-page';
import { MembershipJoin } from '@/features/landing/components/membership-join';
import { MemberDirectory } from '@/features/members/components/public/member-directory';
import { RichContent } from '@/features/landing/components/rich-content';
import { findSection } from '@/features/landing/constants/navigation';
import { getContentPageKey } from '@/features/page-content/pages';
import { getPublicPageContent } from '@/features/page-content/server';
import { isLocale, LOCALE_TAGS, LOCALES, type Locale } from '@/i18n/config';
import {
  EVENTS_PAGE_SLUG,
  eventsPath,
  getSectionRoute,
  localePath,
  SECTION_IDS
} from '@/i18n/routes';
import { getDictionary, getLocale } from '@/i18n/server';

export function generateStaticParams({ params }: { params: { locale: string } }) {
  const { locale } = params;
  if (!isLocale(locale)) return [];

  return SECTION_IDS.flatMap((id) => {
    const { slug, pages } = getSectionRoute(id);
    return Object.values(pages).map((page) => ({ section: slug[locale], page: page[locale] }));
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

/** `?page=` of a list: 1 for anything that is not a page number. */
const pageNumber = (value: string | string[] | undefined) =>
  Math.min(Math.max(Math.trunc(Number(value)) || 1, 1), 10000);

/** The news section, when the address is that of its list of events. */
async function findEventList(params: Params) {
  const { section: sectionSlug, page: slug } = await params;
  const [locale, t] = await Promise.all([getLocale(), getDictionary()]);
  if (sectionSlug !== getSectionRoute('news').slug[locale] || slug !== EVENTS_PAGE_SLUG[locale]) {
    return null;
  }
  const pages = withEventsPage(await getNewsPages());
  const section = findSection(t.common.menu, locale, sectionSlug, { news: pages });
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
    return {
      title: { absolute: `${found.page.label} | VSTA` },
      description: found.body?.description[found.locale] || undefined
    };
  }

  const events = await findEventList(params);
  if (events) return { title: { absolute: `${events.title} | VSTA` } };

  const blog = await findBlogPage(params);
  if (!blog) return {};
  const { locale, category, post } = blog;
  if (category) {
    const path = (item: Locale) => `${localePath(item, 'news')}/${category.slug[item]}`;
    return {
      title: { absolute: `${category.name[locale]} | VSTA` },
      description: category.description[locale] || undefined,
      alternates: {
        canonical: path(locale),
        languages: Object.fromEntries(LOCALES.map((item) => [item, path(item)]))
      }
    };
  }
  const title = post.seoTitle[locale] || post.title[locale];
  const description = post.seoDescription[locale] || post.description[locale] || undefined;
  const image = post.seoImageUrl || post.featuredImageUrl || post.coverImageUrl;
  const keywords = post.seoKeywords[locale];
  const href = (item: Locale) => `${localePath(item, 'news')}/${post.slug[item]}`;

  return {
    title: { absolute: `${title} | VSTA` },
    description,
    keywords: keywords.length ? keywords : undefined,
    alternates: {
      canonical: href(locale),
      languages: Object.fromEntries(LOCALES.map((item) => [item, href(item)]))
    },
    openGraph: {
      title,
      description,
      url: href(locale),
      siteName: 'VSTA',
      type: 'article',
      locale: LOCALE_TAGS[locale].replace('-', '_'),
      publishedTime: post.createdAt,
      modifiedTime: post.updatedAt,
      images: image ? [image] : undefined
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      images: image ? [image] : undefined
    }
  };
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
    if (blog?.post) return <PostPage post={blog.post} section={blog.section} />;
    const translated = await findTranslatedPath(params);
    if (translated) redirect(translated);
    notFound();
  }

  const { locale, section, page, body } = found;
  const content = body?.content[locale];

  return (
    <ContentPage
      section={section}
      page={page}
      article={
        body?.updatedAt
          ? {
              description: body.description[locale],
              updatedAt: body.updatedAt,
              cover: body.coverImageUrl
                ? { url: body.coverImageUrl, caption: body.coverCaption[locale] }
                : undefined
            }
          : undefined
      }
    >
      {section.id === 'members' && page.pageId === 'directory' ? (
        <MemberDirectory page={pageNumber((await searchParams).page)} />
      ) : section.id === 'members' && page.pageId === 'join' ? (
        <MembershipJoin />
      ) : content ? (
        <RichContent content={content} />
      ) : undefined}
    </ContentPage>
  );
}
