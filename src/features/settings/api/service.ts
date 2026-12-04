import { apiClient, type ApiResponse } from '@/lib/api-client';
import { uploadImage } from '@/lib/upload-image';
import type { ContactSettings, MailSettingsPayload, Settings, SiteSettings } from './types';

const SETTINGS = '/settings';

export async function getSettings() {
  return (await apiClient<ApiResponse<Settings>>(SETTINGS)).data;
}

function put(section: 'contact' | 'site' | 'mail', body: object) {
  return apiClient(`${SETTINGS}/${section}`, { method: 'PUT', body: JSON.stringify(body) });
}

async function saveContactSettings(contact: ContactSettings) {
  await put('contact', contact);
}

/** `logo` replaces the saved image. */
async function saveSiteSettings({ site, logo }: { site: SiteSettings; logo?: File }) {
  const logoUrl = logo ? await uploadImage(logo, 'settings') : site.logoUrl;
  await put('site', { ...site, logoUrl });
  return logoUrl;
}

/** The website tab holds both sections, each saved by its own request. */
export async function saveWebsiteSettings({
  contact,
  ...site
}: {
  contact: ContactSettings;
  site: SiteSettings;
  logo?: File;
}) {
  await saveContactSettings(contact);
  return saveSiteSettings(site);
}

export async function saveMailSettings(mail: MailSettingsPayload) {
  await put('mail', mail);
}

export async function sendTestMail(to: string) {
  await apiClient(`${SETTINGS}/mail/test`, { method: 'POST', body: JSON.stringify({ to }) });
}
