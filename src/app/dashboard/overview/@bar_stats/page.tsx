import { getDashboardReport } from '@/features/overview/api/server';
import { BarGraph } from '@/features/overview/components/bar-graph';

export default async function BarStats() {
  const { content } = await getDashboardReport();
  if (!content.posts && !content.events) return null;

  return <BarGraph posts={content.posts} events={content.events} />;
}
