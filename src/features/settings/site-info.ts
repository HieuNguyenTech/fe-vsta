import type { Dictionary, Locale } from '@/i18n/config';
import type { LocalizedValue, PublicSettings, SiteSettings, SocialLink } from './api/types';
import { mapEmbedSrc } from './map-embed';
import { socialHref } from './social-links';

/** Shown until the office saves its own. */
const DEFAULTS = {
  logoUrl: '/vietnamseed-logo.jpg',
  phone: '(84.4) 7345549',
  fax: '(84.4) 7340387',
  email: 'vietnamseed@yahoo.com.vn',
  website: 'https://www.vietnamseed.com.vn'
};

/** `(84.4) 7345549` -> `tel:+8447345549`. */
function phoneHref(phone: string) {
  const digits = phone.replace(/\D/g, '');
  const international = phone.trimStart().startsWith('+') || digits.startsWith('84');
  return `tel:${international ? '+' : ''}${digits}`;
}

/** The saved channels, including those saved as separate Facebook and YouTube addresses. */
export function savedSocialLinks({ socialLinks, facebookUrl, youtubeUrl }: SiteSettings) {
  if (socialLinks) return socialLinks;
  const links: SocialLink[] = [];
  if (facebookUrl) links.push({ icon: 'facebook', url: facebookUrl });
  if (youtubeUrl) links.push({ icon: 'youtube', url: youtubeUrl });
  return links;
}

/** What the website shows: each saved setting, or its default. */
export function resolveSiteInfo(
  { contact, site }: PublicSettings,
  locale: Locale,
  { common, contactPage, home }: Dictionary
) {
  const text = (value: LocalizedValue | undefined, fallback: string) => value?.[locale] || fallback;
  const phone = contact.phone || DEFAULTS.phone;
  const fax = contact.fax || DEFAULTS.fax;
  const website = contact.website || DEFAULTS.website;
  const email = contact.email || DEFAULTS.email;
  const address = text(contact.address, common.contact.address);
  const saved = savedSocialLinks(site);
  const socialLinks: SocialLink[] = saved.length
    ? saved
    : [
        { icon: 'facebook', url: '' },
        { icon: 'youtube', url: '' },
        { icon: 'email', url: email },
        { icon: 'phone', url: phone }
      ];

  return {
    logo: {
      url: site.logoUrl || DEFAULTS.logoUrl,
      line1: common.logo.line1,
      line2: common.logo.line2,
      tagline: common.logo.tagline
    },
    slogan: common.footer.slogan,
    about: common.footer.about,
    copyright: common.footer.copyright,
    /** PDF files the footer opens; empty until the office uploads them. */
    legalFiles: { terms: site.termsUrl ?? '', privacy: site.privacyUrl ?? '' },
    /** The application form of the join page; empty until the office uploads it. */
    applicationFormUrl: site.applicationFormUrl ?? '',
    description: home.meta.description,
    socialLinks: socialLinks.map(({ icon, url }) => ({
      icon,
      href: socialHref(url)
    })),
    contact: {
      address,
      // Share links cannot be framed: without an embed code, the map searches for the address.
      mapEmbedUrl:
        mapEmbedSrc(contact.mapEmbed ?? '') ||
        `https://www.google.com/maps?q=${encodeURIComponent(address)}&hl=${locale}&output=embed`,
      // Without a saved link, Google Maps searches for the address.
      mapUrl:
        contact.mapUrl ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
      phone,
      phoneHref: phoneHref(phone),
      fax,
      // Phone and fax on one line; the default has its own wording.
      phoneLine:
        contact.phone || contact.fax
          ? `${contactPage.phone}: ${phone} · ${contactPage.fax}: ${fax}`
          : common.contact.phone,
      email,
      website,
      websiteLabel: website.replace(/^https?:\/\//, '').replace(/\/$/, '')
    }
  };
}

export type SiteInfo = ReturnType<typeof resolveSiteInfo>;
