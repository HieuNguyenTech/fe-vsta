import { getDashboardReport } from '@/features/overview/api/server';
import { PieGraph } from '@/features/overview/components/pie-graph';

export default async function PieStats() {
  const { members } = await getDashboardReport();
  if (!members) return null;

  return <PieGraph byField={members.byField} />;
}
