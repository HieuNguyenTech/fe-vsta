import * as z from 'zod';
import { mapEmbedSrc } from '../map-embed';
import { SOCIAL_ICONS, socialHref } from '../social-links';

type Messages = {
  invalidEmail: string;
  invalidUrl: string;
  invalidPort: string;
  invalidLink: string;
  invalidMapEmbed: string;
};

const localized = z.object({ vi: z.string(), en: z.string() });

/** Every field may be left empty. */
const optionalEmail = (message: string) => z.union([z.literal(''), z.email(message)]);
const optionalUrl = (message: string) =>
  z.union([z.literal(''), z.url({ protocol: /^https?$/, error: message })]);

export function createContactSchema(messages: Messages) {
  return z.object({
    address: localized,
    phone: z.string(),
    fax: z.string(),
    email: optionalEmail(messages.invalidEmail),
    website: optionalUrl(messages.invalidUrl),
    mapUrl: optionalUrl(messages.invalidUrl),
    mapEmbed: z
      .string()
      .refine((value) => !value.trim() || mapEmbedSrc(value) !== '', messages.invalidMapEmbed)
  });
}

export function createSiteSchema(messages: Messages) {
  return z.object({
    logoUrl: z.string(),
    logo: z.array(z.file()),
    termsUrl: z.string(),
    termsFile: z.file().optional(),
    privacyUrl: z.string(),
    privacyFile: z.file().optional(),
    applicationFormUrl: z.string(),
    applicationFormFile: z.file().optional(),
    socialLinks: z.array(
      z.object({
        icon: z.enum(SOCIAL_ICONS),
        url: z.string().refine((value) => socialHref(value) !== '', messages.invalidLink)
      })
    )
  });
}

export function createMailSchema(messages: Messages) {
  return z.object({
    host: z.string(),
    port: z
      .number({ error: messages.invalidPort })
      .int(messages.invalidPort)
      .min(1, messages.invalidPort)
      .max(65535, messages.invalidPort),
    user: z.string(),
    password: z.string(),
    from: z.string(),
    loginUrl: optionalUrl(messages.invalidUrl)
  });
}

export function createWebsiteSchema(messages: Messages) {
  return createContactSchema(messages).extend(createSiteSchema(messages).shape);
}

export type WebsiteValues = z.infer<ReturnType<typeof createWebsiteSchema>>;
export type MailValues = z.infer<ReturnType<typeof createMailSchema>>;
