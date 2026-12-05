import type { Role } from './api/types';

/** The backend's system role for a member's login. */
export function isMemberRole(role: Role) {
  return role.isSystem && role.slug === 'association_member';
}
