import * as z from 'zod';
import { MAX_ATTACHMENTS, MAX_ATTACHMENTS_SIZE } from '@/features/members/api/types';

type Messages = {
  required: string;
  invalidEmail: string;
  attachmentsRequired: string;
  tooManyFiles: string;
  filesTooLarge: string;
  agreeRequired: string;
};

export function createMembershipSchema(messages: Messages) {
  const required = z.string().trim().min(1, messages.required);

  return z.object({
    /** The business name. */
    name: required,
    taxCode: required,
    email: z.email(messages.invalidEmail),
    phone: required,
    province: z.string(),
    field: z.string(),
    introduction: z.string(),
    attachments: z
      .array(z.file())
      .min(1, messages.attachmentsRequired)
      .max(MAX_ATTACHMENTS, messages.tooManyFiles)
      .refine(
        (files) => files.reduce((total, file) => total + file.size, 0) <= MAX_ATTACHMENTS_SIZE,
        messages.filesTooLarge
      ),
    agree: z.boolean().refine(Boolean, messages.agreeRequired)
  });
}

export type MembershipValues = z.infer<ReturnType<typeof createMembershipSchema>>;
