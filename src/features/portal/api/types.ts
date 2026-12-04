import type { ApplicantType, MemberField, MemberProfile } from '@/features/members/api/types';

/** What a member sees of their own record. */
export type OwnProfile = {
  id: string;
  applicantType: ApplicantType;
  name: string;
  taxCode?: string;
  representative?: string;
  position?: string;
  email: string;
  phone: string;
  province?: string;
  field?: MemberField;
  introduction?: string;
  branches?: string[];
  joinedYear?: number;
  profile: MemberProfile;
};
