import type { Dictionary, Locale } from '@/i18n/config';
import type { LocalizedValue, PublicSettings } from './api/types';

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

  return {
    logo: {
      url: site.logoUrl || DEFAULTS.logoUrl,
      line1: text(site.nameLine1, common.logo.line1),
      line2: text(site.nameLine2, common.logo.line2),
      tagline: site.tagline || common.logo.tagline
    },
    slogan: text(site.slogan, common.footer.slogan),
    about: text(site.about, common.footer.about),
    copyright: text(site.copyright, common.footer.copyright),
    description: text(site.description, home.meta.description),
    facebookUrl: site.facebookUrl,
    youtubeUrl: site.youtubeUrl,
    contact: {
      address: text(contact.address, common.contact.address),
      phone,
      phoneHref: phoneHref(phone),
      fax,
      // Phone and fax on one line; the default has its own wording.
      phoneLine:
        contact.phone || contact.fax
          ? `${contactPage.phone}: ${phone} · ${contactPage.fax}: ${fax}`
          : common.contact.phone,
      email: contact.email || DEFAULTS.email,
      website,
      websiteLabel: website.replace(/^https?:\/\//, '').replace(/\/$/, '')
    }
  };
}

export type SiteInfo = ReturnType<typeof resolveSiteInfo>;
