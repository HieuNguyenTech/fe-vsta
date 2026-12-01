import * as z from 'zod';

export function createLoginSchema(messages: {
  email: string;
  passwordRequired: string;
  passwordTooLong: string;
}) {
  return z.object({
    email: z.email(messages.email),
    password: z.string().min(1, messages.passwordRequired).max(200, messages.passwordTooLong)
  });
}

export type LoginValues = z.infer<ReturnType<typeof createLoginSchema>>;
