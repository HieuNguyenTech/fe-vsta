import type { Metadata } from 'next';
import { pickText } from '@/features/members/localized';
import { notFound, redirect } from 'next/navigation';
import { PublicationDetailPage } from '@/features/publications/components/public/publication-detail';
import { findBookPublication } from '@/features/publications/book';
import { getPublicPublication, getPublicPublications } from '@/features/publications/server';
import { LegalDocumentDetailPage } from '@/features/legal-documents/components/public/legal-document-detail';
import { getPublicLegalDocument } from '@/features/legal-documents/server';
import { ResearchDetailPage } from '@/features/research/components/public/research-detail';
import { getPublicResearchProject } from '@/features/research/server';
import { EventDetailPage } from '@/features/events/components/public/event-detail';
import { BranchDetail } from '@/features/branches/components/public/branch-detail';
import { getPublicBranch } from '@/features/branches/server';
import { getPublicEvent } from '@/features/events/server';
import { MemberProfilePage } from '@/features/members/components/public/member-profile';
import { getMemberVarieties, getPublicProfile } from '@/features/members/server';
import { LOCALE_TAGS, LOCALES } from '@/i18n/config';
import { EVENTS_PAGE_SLUG, eventsPath, getSectionRoute, localePath } from '@/i18n/routes';
import { getLocale } from '@/i18n/server';

type Props = PageProps<'/[locale]/[section]/[page]/[item]'>;

export const dynamicParams = true;

/** The pages this deep are those of the members, under the directory, and of the events. */
async function findMember(params: Props['params']) {
  const [{ section, page, item }, locale] = await Promise.all([params, getLocale()]);
  const members = getSectionRoute('members');
  if (section !== members.slug[locale] || page !== members.pages.directory[locale]) return null;
  return getPublicProfile(item);
}

/** The publication of the address, under the list of the library's publications. */
async function findPublication(params: Props['params']) {
  const [{ section, page, item }, locale] = await Promise.all([params, getLocale()]);
  const library = getSectionRoute('library');
  if (section !== library.slug[locale] || page !== library.pages.publications[locale]) return null;
  const publication = await getPublicPublication(item);
  // The special publication is read on its own page.
  if (publication && publication.id === (await findBook())?.id) {
    redirect(localePath(locale, 'library.book'));
  }
  return publication;
}

/** The legal document of the address, under the library of legal documents. */
async function findLegalDocument(params: Props['params']) {
  const [{ section, page, item }, locale] = await Promise.all([params, getLocale()]);
  const legal = getSectionRoute('legal');
  if (section !== legal.slug[locale] || page !== legal.pages.library[locale]) return null;
  return getPublicLegalDocument(item);
}

/** The research project of the address, under the list of research projects. */
async function findResearchProject(params: Props['params']) {
  const [{ section, page, item }, locale] = await Promise.all([params, getLocale()]);
  const science = getSectionRoute('science');
  if (section !== science.slug[locale] || page !== science.pages.projects[locale]) return null;
  return getPublicResearchProject(item);
}

async function findBook() {
  return findBookPublication(await getPublicPublications());
}

async function findBranch(params: Props['params']) {
  const [{ section, page, item }, locale] = await Promise.all([params, getLocale()]);
  const members = getSectionRoute('members');
  if (section !== members.slug[locale] || page !== members.pages.branches[locale]) return null;
  return getPublicBranch(item);
}

/**
 * The event of the address, if it is one of an event. Asked for with its slug in another language,
 * it comes with the address to go to instead.
 */
async function findEvent(params: Props['params']) {
  const [{ section, page, item }, locale] = await Promise.all([params, getLocale()]);
  if (section !== getSectionRoute('news').slug[locale] || page !== EVENTS_PAGE_SLUG[locale]) {
    return null;
  }
  const event = await getPublicEvent(locale, item);
  if (event) return { locale, event, moved: null };
  for (const other of LOCALES) {
    if (other === locale) continue;
    const translated = await getPublicEvent(other, item);
    if (translated) {
      return {
        locale,
        event: translated,
        moved: eventsPath(locale, translated.slug[locale])
      };
    }
  }
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await findEvent(params);
  if (found) {
    const { locale, event } = found;
    const title = event.title[locale];
    const description = event.description[locale] || undefined;
    const images = event.coverImageUrl ? [event.coverImageUrl] : undefined;

    return {
      title: { absolute: `${title} | VSTA` },
      description,
      alternates: {
        canonical: eventsPath(locale, event.slug[locale]),
        languages: Object.fromEntries(
          LOCALES.map((item) => [item, eventsPath(item, event.slug[item])])
        )
      },
      openGraph: {
        title,
        description,
        url: eventsPath(locale, event.slug[locale]),
        siteName: 'VSTA',
        type: 'website',
        locale: LOCALE_TAGS[locale].replace('-', '_'),
        images
      },
      twitter: {
        card: images ? 'summary_large_image' : 'summary',
        title,
        description,
        images
      }
    };
  }

  const publication = await findPublication(params);
  if (publication) {
    return {
      title: { absolute: `${publication.title} | VSTA` },
      description: publication.description || undefined,
      openGraph: {
        title: publication.title,
        description: publication.description || undefined,
        images: publication.coverUrl ? [publication.coverUrl] : undefined
      }
    };
  }

  const legalDocument = await findLegalDocument(params);
  if (legalDocument) {
    return {
      title: { absolute: `${legalDocument.title} | VSTA` },
      description: legalDocument.scope.slice(0, 200) || undefined
    };
  }

  const researchProject = await findResearchProject(params);
  if (researchProject) {
    const locale = await getLocale();
    return {
      title: { absolute: `${pickText(researchProject.title, locale)} | VSTA` },
      description: pickText(researchProject.objective, locale).slice(0, 200) || undefined
    };
  }

  const [member, locale] = await Promise.all([findMember(params), getLocale()]);
  if (!member) {
    const branch = await findBranch(params);
    return branch ? { title: { absolute: `${branch.branch.name} | VSTA` } } : {};
  }

  return {
    title: { absolute: `${member.name} | VSTA` },
    description: pickText(member.profile.activity, locale) || undefined
  };
}

export default async function ItemPage({ params, searchParams }: Props) {
  const found = await findEvent(params);
  if (found) {
    if (found.moved) redirect(found.moved);
    return <EventDetailPage event={found.event} />;
  }

  const publication = await findPublication(params);
  if (publication) {
    const page = Number((await searchParams).page);
    return (
      <PublicationDetailPage
        publication={publication}
        startPage={Number.isInteger(page) && page > 0 && page < 100000 ? page : undefined}
      />
    );
  }

  const legalDocument = await findLegalDocument(params);
  if (legalDocument) return <LegalDocumentDetailPage document={legalDocument} />;

  const researchProject = await findResearchProject(params);
  if (researchProject) return <ResearchDetailPage project={researchProject} />;

  const member = await findMember(params);
  if (!member) {
    const branch = await findBranch(params);
    if (!branch) notFound();
    return <BranchDetail id={(await params).item} />;
  }

  return <MemberProfilePage member={member} varieties={await getMemberVarieties(member.id)} />;
}
