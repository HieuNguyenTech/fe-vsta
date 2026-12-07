import PageContainer from '@/components/layout/page-container';
import { PERMISSIONS } from '@/features/auth/permissions';
import { canAccess } from '@/features/auth/server/current-user';
import { AddMemberButton } from '@/features/members/components/add-member-button';
import { MemberTransferButtons } from '@/features/members/components/member-transfer-buttons';
import { MembersTable } from '@/features/members/components/members-table';
import { getDashboardDictionary } from '@/i18n/dashboard/server';

export async function generateMetadata() {
  const { meta } = await getDashboardDictionary();

  return { title: meta.members };
}

export default async function MemberListPage() {
  const access = await canAccess(PERMISSIONS.memberRead);
  const t = await getDashboardDictionary();

  return (
    <PageContainer
      access={access}
      pageTitle={t.members.title}
      pageDescription={t.members.description}
      pageHeaderAction={
        <div className='flex flex-wrap gap-2'>
          <MemberTransferButtons />
          <AddMemberButton />
        </div>
      }
    >
      <MembersTable />
    </PageContainer>
  );
}
