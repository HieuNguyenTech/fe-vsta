import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';
import { LEGAL_DOCUMENT_STATUSES, LEGAL_DOCUMENT_TYPES } from '../kinds';

/** A date box holds `YYYY-MM-DD`, or nothing. */
const optionalDate = (message: string) => z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, message);

export function getLegalDocumentSchema(t: DashboardDictionary['validation']) {
  return z.object({
    title: z.string().trim().min(1, t.nameRequired).max(500, t.nameTooLong),
    number: z.string().trim().max(100, t.nameTooLong),
    type: z.enum(LEGAL_DOCUMENT_TYPES),
    status: z.enum(LEGAL_DOCUMENT_STATUSES),
    issuer: z.string().trim().max(200, t.nameTooLong),
    issuedDate: optionalDate(t.dateInvalid),
    effectiveDate: optionalDate(t.dateInvalid),
    scope: z.string().trim().max(5000, t.descriptionTooLong),
    outline: z.array(
      z.object({
        label: z.string().trim().max(80, t.nameTooLong),
        title: z.string().trim().min(1, t.nameRequired).max(300, t.nameTooLong)
      })
    ),
    related: z.array(z.string()),
    references: z.array(
      z.object({
        title: z.string().trim().min(1, t.nameRequired).max(300, t.nameTooLong),
        url: z
          .string()
          .trim()
          .max(2000, t.nameTooLong)
          .refine((value) => /^https?:\/\/\S+$/i.test(value), t.urlFormat)
      })
    )
  });
}

export type LegalDocumentFormValues = z.infer<ReturnType<typeof getLegalDocumentSchema>>;
