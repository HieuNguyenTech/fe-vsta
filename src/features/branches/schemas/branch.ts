import * as z from 'zod';
import type { DashboardDictionary } from '@/i18n/dashboard/config';
import { BRANCH_STATUSES, MAX_BRANCH_DEPUTIES } from '../api/types';

// The same limits as the backend's branch DTOs; the inputs stop at the same lengths.
export function getBranchSchema(t: DashboardDictionary['validation']) {
  const email = z.email();
  const requiredName = z.string().trim().min(1, t.nameRequired).max(150, t.nameTooLong);
  const phone = z.string().trim().max(30);
  /** Empty for none. */
  const optionalEmail = z
    .string()
    .trim()
    .max(254)
    .refine((value) => value === '' || email.safeParse(value).success, t.email);
  const officer = z.object({
    /** Empty for a person who is typed in. */
    memberId: z.string(),
    name: requiredName,
    phone,
    email: optionalEmail
  });

  return z.object({
    name: requiredName,
    status: z.enum(BRANCH_STATUSES),
    // A list like the deputies, so both are edited the same way.
    leader: z.array(officer).max(1),
    deputies: z.array(officer).max(MAX_BRANCH_DEPUTIES),
    scope: z.string().trim().max(2000),
    phone,
    email: optionalEmail,
    description: z.string().trim().max(2000)
  });
}

export type BranchFormValues = z.infer<ReturnType<typeof getBranchSchema>>;
