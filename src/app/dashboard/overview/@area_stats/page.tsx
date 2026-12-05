import { getDashboardReport } from '@/features/overview/api/server';
import { AreaGraph } from '@/features/overview/components/area-graph';

export default async function AreaStats() {
  const { members } = await getDashboardReport();
  if (!members) return null;

  return <AreaGraph applications={members.applications} approvals={members.approvals} />;
}
