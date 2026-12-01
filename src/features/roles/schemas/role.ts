import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

// Same limits as the backend's role DTO.
export function getRoleSchema(t: DashboardDictionary['validation']) {
  return z.object({
    name: z.string().trim().min(1, t.nameRequired).max(100, t.nameTooLong),
    slug: z.string().regex(/^[a-z][a-z0-9_-]{1,49}$/, t.roleSlug),
    permissions: z.array(z.string())
  });
}

export type RoleFormValues = z.infer<ReturnType<typeof getRoleSchema>>;
