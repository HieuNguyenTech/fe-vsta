import * as z from 'zod';
import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { CONTACT_STATUSES } from '../api/types';

// The same limits as the backend's reply DTO; the inputs stop at the same lengths.
export const MAX_REPLY_SUBJECT = 200;
export const MAX_REPLY_MESSAGE = 10_000;

/** `template` is the text the reply starts with: sending it unchanged says nothing. */
export function getReplySchema(t: DashboardDictionary['contacts'], template: string) {
  return z.object({
    subject: z.string().trim().min(1, t.subjectRequired).max(MAX_REPLY_SUBJECT),
    message: z
      .string()
      .trim()
      .min(1, t.replyRequired)
      .max(MAX_REPLY_MESSAGE)
      .refine((value) => value !== template.trim(), t.replyRequired),
    status: z.enum(CONTACT_STATUSES)
  });
}
