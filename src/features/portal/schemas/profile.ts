import * as z from 'zod';

type Messages = { invalidEmail: string; invalidUrl: string; invalidNumber: string };

/** One text per website language. */
const localized = z.object({ vi: z.string(), en: z.string() });

/** Every field may be left empty. */
export function createProfileSchema(messages: Messages) {
  return z.object({
    activity: localized,
    about: localized,
    address: localized,
    website: z.union([z.literal(''), z.url({ protocol: /^https?$/, error: messages.invalidUrl })]),
    publicEmail: z.union([z.literal(''), z.email(messages.invalidEmail)]),
    publicPhone: z.string(),
    representatives: z.array(
      z.object({ name: z.string(), title: localized, image: z.string().optional() })
    ),
    profileImage: z.string().optional(),
    logo: z.string().optional()
  });
}

export type ProfileValues = z.infer<ReturnType<typeof createProfileSchema>>;
