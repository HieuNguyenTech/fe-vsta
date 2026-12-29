import type { Metadata } from 'next';
import { pickText } from '@/features/members/localized';
import { notFound, redirect } from 'next/navigation';
import { PublicationDetailPage } from '@/features/publications/components/public/publication-detail';
import { getPublicPublication } from '@/features/publications/server';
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
import { getSiteInfo } from '@/features/settings/server';
import { LOCALES } from '@/i18n/config';
import { EVENTS_PAGE_SLUG, eventsPath, getSectionRoute, localePath } from '@/i18n/routes';
import { getLocale } from '@/i18n/server';
import { shareMetadata } from '@/lib/seo';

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
  return getPublicPublication(item);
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
    return shareMetadata({
      locale,
      title: event.title[locale],
      description: event.description[locale],
      path: eventsPath(locale, event.slug[locale]),
      languagePath: (item) => eventsPath(item, event.slug[item]),
      image: event.coverImageUrl
    });
  }

  const [{ section, page, item }, locale] = await Promise.all([params, getLocale()]);
  const path = `${localePath(locale)}/${section}/${page}/${item}`;
  const share = async (title: string, description?: string, image?: string) =>
    shareMetadata({
      locale,
      title,
      description: description || (await getSiteInfo()).description,
      path,
      image
    });

  const publication = await findPublication(params);
  if (publication) {
    return share(publication.title, publication.description, publication.coverUrl);
  }

  const legalDocument = await findLegalDocument(params);
  if (legalDocument) return share(legalDocument.title, legalDocument.scope);

  const researchProject = await findResearchProject(params);
  if (researchProject) {
    return share(
      pickText(researchProject.title, locale),
      pickText(researchProject.objective, locale)
    );
  }

  const member = await findMember(params);
  if (member) {
    const description =
      pickText(member.profile.about, locale) ||
      pickText(member.profile.activity, locale) ||
      member.introduction;
    return share(member.name, description, member.profile.logo);
  }

  const branch = await findBranch(params);
  return branch ? share(branch.branch.name) : {};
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
