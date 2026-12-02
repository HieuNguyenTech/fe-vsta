import * as z from 'zod';
import { DATE_VALUE_PATTERN } from '@/lib/date-input';
import { CIRCULATION_FORMS, MAX_DOCUMENT_SIZE, VALIDITIES } from '../api/types';

type Messages = { required: string; invalidDate: string; invalidFile: string };

export function createVarietySchema(messages: Messages) {
  const required = z.string().trim().min(1, messages.required);

  return z.object({
    name: required,
    code: required,
    categoryId: required,
    species: required,
    form: z.enum(CIRCULATION_FORMS),
    author: z.string(),
    decisionNumber: z.string(),
    /** `YYYY-MM-DD`, or empty for none. */
    issuedOn: z
      .string()
      .refine((value) => value === '' || DATE_VALUE_PATTERN.test(value), messages.invalidDate),
    growthDuration: z.string(),
    averageYield: z.string(),
    region: z.string(),
    validity: z.enum(VALIDITIES),
    file: z
      .file()
      .max(MAX_DOCUMENT_SIZE, messages.invalidFile)
      .mime('application/pdf', messages.invalidFile)
      .optional(),
    removeDocument: z.boolean()
  });
}

export type VarietyValues = z.infer<ReturnType<typeof createVarietySchema>>;
