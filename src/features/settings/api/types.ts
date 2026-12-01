import type { Locale } from '@/i18n/config';

/** An empty or missing text means that the website shows its default. */
export type LocalizedValue = Partial<Record<Locale, string>>;

export type ContactSettings = {
  address?: LocalizedValue;
  phone?: string;
  fax?: string;
  email?: string;
  website?: string;
};

export type SiteSettings = {
  nameLine1?: LocalizedValue;
  nameLine2?: LocalizedValue;
  tagline?: string;
  slogan?: LocalizedValue;
  about?: LocalizedValue;
  copyright?: LocalizedValue;
  /** For search engines. */
  description?: LocalizedValue;
  logoUrl?: string;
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
