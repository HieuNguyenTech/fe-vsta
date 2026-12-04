import { PERMISSIONS } from '@/features/auth/permissions';

/** Any one of these opens the approvals page; the backend shows each user their own types. */
export const APPROVER_PERMISSIONS = [
  PERMISSIONS.blogManage,
  PERMISSIONS.eventManage,
  PERMISSIONS.researchApprove,
  PERMISSIONS.productManage,
  PERMISSIONS.memberManage
];
