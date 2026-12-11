import { apiClient, type ApiResponse } from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import { uploadLargeFile } from '@/lib/upload-large-file';
import type { ContactSettings, MailSettingsPayload, Settings, SiteSettings } from './types';

const SETTINGS = '/settings';

export async function getSettings() {
  return (await apiClient<ApiResponse<Settings>>(SETTINGS)).data;
}

function put(section: 'contact' | 'site' | 'mail', body: object) {
  return apiClient(`${SETTINGS}/${section}`, {
    method: 'PUT',
    body: JSON.stringify(body)
  });
}

async function saveContactSettings(contact: ContactSettings) {
  await put('contact', contact);
}

type SiteFiles = { logo?: File; terms?: File; privacy?: File; applicationForm?: File };

/** Each file given replaces the saved one; returns the addresses now saved. */
async function saveSiteSettings({
  site,
  logo,
  terms,
  privacy,
  applicationForm
}: { site: SiteSettings } & SiteFiles) {
  const [logoUrl, termsUrl, privacyUrl, applicationFormUrl] = await Promise.all([
    logo ? uploadImage(logo, 'settings') : site.logoUrl,
    terms ? uploadLargeFile(terms) : site.termsUrl,
    privacy ? uploadLargeFile(privacy) : site.privacyUrl,
    applicationForm ? uploadLargeFile(applicationForm) : site.applicationFormUrl
  ]);
  await put('site', { ...site, logoUrl, termsUrl, privacyUrl, applicationFormUrl });
  return { logoUrl, termsUrl, privacyUrl, applicationFormUrl };
}

/** The website tab holds both sections, each saved by its own request. */
export async function saveWebsiteSettings({
  contact,
  ...site
}: {
  contact: ContactSettings;
  site: SiteSettings;
} & SiteFiles) {
  await saveContactSettings(contact);
  return saveSiteSettings(site);
}

export async function saveMailSettings(mail: MailSettingsPayload) {
  await put('mail', mail);
}

export async function sendTestMail(to: string) {
  await apiClient(`${SETTINGS}/mail/test`, {
    method: 'POST',
    body: JSON.stringify({ to })
  });
}
