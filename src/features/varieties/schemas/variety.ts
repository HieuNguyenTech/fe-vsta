import * as z from 'zod';
import { CIRCULATION_FORMS, CROP_GROUPS, MAX_DOCUMENT_SIZE, VALIDITIES } from '../api/types';

type Messages = { required: string; invalidFile: string };

export function createVarietySchema(messages: Messages) {
  const required = z.string().trim().min(1, messages.required);

  return z.object({
    name: required,
    code: required,
    cropGroup: z.enum(CROP_GROUPS),
    species: required,
    form: z.enum(CIRCULATION_FORMS),
    author: z.string(),
    decisionNumber: z.string(),
    issuedOn: z.string(),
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
