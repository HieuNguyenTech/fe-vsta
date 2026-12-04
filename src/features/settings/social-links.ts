/** The channels the office can pick an icon for. */
export const SOCIAL_ICONS = [
  'facebook',
  'youtube',
  'tiktok',
  'instagram',
  'linkedin',
  'zalo',
  'email',
  'phone',
  'website'
] as const;

export type SocialIcon = (typeof SOCIAL_ICONS)[number];

export const SOCIAL_LABELS: Record<SocialIcon, string> = {
  facebook: 'Facebook',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  zalo: 'Zalo',
  email: 'Email',
  phone: 'Phone',
  website: 'Website'
};

export const MAX_SOCIAL_LINKS = 12;

/** The address of a channel as typed (a link, an email or a phone number); empty when unusable. */
export function socialHref(value: string) {
  const text = value.trim();
  if (/^(https?:\/\/|mailto:|tel:)\S+$/i.test(text)) return text;
  if (/^[^\s@:/]+@[^\s@:/]+\.[^\s@:/]+$/.test(text)) return `mailto:${text}`;
  if (/^\+?[\d\s().-]{6,}$/.test(text)) return `tel:${text.replace(/[^\d+]/g, '')}`;
  return '';
}
