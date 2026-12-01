import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { EventDetailPage } from '@/features/events/components/public/event-detail';
import { getPublicEvent } from '@/features/events/server';
import { MemberProfilePage } from '@/features/members/components/public/member-profile';
import { getMemberVarieties, getPublicProfile } from '@/features/members/server';
import { LOCALE_TAGS, LOCALES } from '@/i18n/config';
import { EVENTS_PAGE_SLUG, eventsPath, getSectionRoute } from '@/i18n/routes';
import { getLocale } from '@/i18n/server';

type Props = PageProps<'/[locale]/[section]/[page]/[item]'>;

/** The pages this deep are those of the members, under the directory, and of the events. */
async function findMember(params: Props['params']) {
  const [{ section, page, item }, locale] = await Promise.all([params, getLocale()]);
  const members = getSectionRoute('members');
  if (section !== members.slug[locale] || page !== members.pages.directory[locale]) return null;
  return getPublicProfile(item);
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
      return { locale, event: translated, moved: eventsPath(locale, translated.slug[locale]) };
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
      twitter: { card: images ? 'summary_large_image' : 'summary', title, description, images }
    };
  }

  const member = await findMember(params);
  if (!member) return {};

  return {
    title: { absolute: `${member.name} | VSTA` },
    description: member.profile.activity || undefined
  };
}

export default async function ItemPage({ params }: Props) {
  const found = await findEvent(params);
  if (found) {
    if (found.moved) redirect(found.moved);
    return <EventDetailPage event={found.event} />;
  }

  const member = await findMember(params);
  if (!member) notFound();

  return <MemberProfilePage member={member} varieties={await getMemberVarieties(member.id)} />;
}
