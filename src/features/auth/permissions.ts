import type { CurrentUser } from './types';

/** Mirrors the permission names declared by the backend. */
export const PERMISSIONS = {
  userRead: 'user:read',
  userManage: 'user:manage',
  roleRead: 'role:read',
  roleManage: 'role:manage',
  contactRead: 'contact:read',
  contactManage: 'contact:manage',
  memberRead: 'member:read',
  memberManage: 'member:manage',
  settingsManage: 'settings:manage',
  memberPortal: 'member:portal',
  productRead: 'product:read',
  productManage: 'product:manage',
  associationManage: 'association:manage',
  legalManage: 'legal:manage',
  researchManage: 'research:manage',
  researchApprove: 'research:approve',
  blogManage: 'blog:manage',
  eventManage: 'event:manage',
  eventRegistrationRead: 'event:registration:read',
  eventRegistrationManage: 'event:registration:manage'
} as const;

// UI convenience only: the backend enforces every permission on its own.
export function hasPermissions(user: CurrentUser, ...required: string[]) {
  return user.isSuperAdmin || required.every((permission) => user.permissions.includes(permission));
}

/** An account that can only use the member area. */
export function isMemberOnly({ isSuperAdmin, permissions }: CurrentUser) {
  return (
    !isSuperAdmin &&
    permissions.length > 0 &&
    permissions.every((permission) => permission === PERMISSIONS.memberPortal)
  );
}
