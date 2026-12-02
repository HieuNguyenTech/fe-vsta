import type { Branch, BranchOfficer, BranchPayload } from '../api/types';
import type { BranchFormValues } from '../schemas/branch';

export type OfficerValues = BranchFormValues['deputies'][number];

const officerValues = ({ memberId, name, phone, email }: BranchOfficer): OfficerValues => ({
  memberId: memberId ?? '',
  name,
  phone: phone ?? '',
  email: email ?? ''
});

export function branchFormDefaults(branch?: Branch): BranchFormValues {
  return {
    name: branch?.name ?? '',
    status: branch?.status ?? 'active',
    leader: branch?.leader ? [officerValues(branch.leader)] : [],
    deputies: branch?.deputies.map(officerValues) ?? [],
    scope: branch?.scope ?? '',
    phone: branch?.phone ?? '',
    email: branch?.email ?? '',
    description: branch?.description ?? ''
  };
}

const officerPayload = ({ memberId, ...officer }: OfficerValues) => ({
  ...officer,
  memberId: memberId || undefined
});

export function toBranchPayload({ leader, deputies, ...values }: BranchFormValues): BranchPayload {
  return {
    ...values,
    leader: leader[0] ? officerPayload(leader[0]) : null,
    deputies: deputies.map(officerPayload)
  };
}
