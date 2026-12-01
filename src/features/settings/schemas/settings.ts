import * as z from 'zod';

type Messages = { invalidEmail: string; invalidUrl: string; invalidPort: string };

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
    website: optionalUrl(messages.invalidUrl)
  });
}

export function createSiteSchema(messages: Messages) {
  return z.object({
    nameLine1: localized,
    nameLine2: localized,
    tagline: z.string(),
    slogan: localized,
    about: localized,
    copyright: localized,
    description: localized,
    logoUrl: z.string(),
    logo: z.array(z.file()),
    facebookUrl: optionalUrl(messages.invalidUrl),
    youtubeUrl: optionalUrl(messages.invalidUrl)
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

export type ContactValues = z.infer<ReturnType<typeof createContactSchema>>;
export type SiteValues = z.infer<ReturnType<typeof createSiteSchema>>;
export type MailValues = z.infer<ReturnType<typeof createMailSchema>>;
