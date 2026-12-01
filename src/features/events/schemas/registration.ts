import * as z from 'zod';
import { MAX_ATTENDEES } from '../api/types';

type Messages = { required: string; invalidEmail: string };

export function createRegistrationSchema(messages: Messages) {
  const required = z.string().trim().min(1, messages.required);

  return z.object({
    name: required,
    organization: required,
    email: z.string().trim().pipe(z.email(messages.invalidEmail)),
    attendees: z.number().int().min(1).max(MAX_ATTENDEES)
  });
}

export type RegistrationValues = z.infer<ReturnType<typeof createRegistrationSchema>>;
