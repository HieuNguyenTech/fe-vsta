import { getDashboardReport } from '@/features/overview/api/server';
import { RecentApplications } from '@/features/overview/components/recent-applications';

export default async function Sales() {
  const { members } = await getDashboardReport();
  if (!members) return null;

  return <RecentApplications items={members.recent} />;
}
