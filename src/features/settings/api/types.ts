import type { Locale } from '@/i18n/config';
import type { SocialIcon } from '../social-links';

/** An empty or missing text means that the website shows its default. */
export type LocalizedValue = Partial<Record<Locale, string>>;

export type ContactSettings = {
  address?: LocalizedValue;
  phone?: string;
  fax?: string;
  email?: string;
  website?: string;
  /** Google Maps link of the address. */
  mapUrl?: string;
  /** Embed code of Google Maps, for the map of the contact page. */
  mapEmbed?: string;
};

export type SocialLink = { icon: SocialIcon; url: string };

export type SiteSettings = {
  logoUrl?: string;
  /** PDF files the footer opens in a dialog. */
  termsUrl?: string;
  privacyUrl?: string;
  /** The application form the join page offers for download (PDF or Word). */
  applicationFormUrl?: string;
  /** The round buttons of the footer, in order. Empty: the website shows its default ones. */
  socialLinks?: SocialLink[];
  /** Saved before `socialLinks`; only read. */
  facebookUrl?: string;
  youtubeUrl?: string;
};

export type PublicSettings = { contact: ContactSettings; site: SiteSettings };

export type MailSettings = {
  host?: string;
  port?: number;
  user?: string;
  from?: string;
  loginUrl?: string;
  /** The password itself is never returned. */
  hasPassword: boolean;
  /** Where the server in use is set. */
  source: 'database' | 'environment' | 'none';
};

export type Settings = PublicSettings & { mail: MailSettings };

export type MailSettingsPayload = {
  host: string;
  port?: number;
  user: string;
  /** Omit to keep the saved one. */
  password?: string;
  from: string;
  loginUrl: string;
};
