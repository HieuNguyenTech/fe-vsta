import * as z from 'zod';

type Messages = { invalidEmail: string; invalidUrl: string; invalidNumber: string };

/** Every field may be left empty. */
export function createProfileSchema(messages: Messages) {
  const count = z
    .number()
    .int(messages.invalidNumber)
    .min(0, messages.invalidNumber)
    .max(100000, messages.invalidNumber)
    .optional();

  return z.object({
    activity: z.string(),
    about: z.string(),
    address: z.string(),
    website: z.union([z.literal(''), z.url({ protocol: /^https?$/, error: messages.invalidUrl })]),
    publicEmail: z.union([z.literal(''), z.email(messages.invalidEmail)]),
    publicPhone: z.string(),
    representative: z.string(),
    representativeTitle: z.string(),
    circulatingCount: count,
    protectedCount: count,
    agentProvinceCount: count
  });
}

export type ProfileValues = z.infer<ReturnType<typeof createProfileSchema>>;
