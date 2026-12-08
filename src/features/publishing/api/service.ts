import { apiClient } from '@/lib/api-client';
import type { ScheduleChange } from './types';

const OFFICE = '/publishing/schedules';
const PORTAL = '/member-portal/publishing-schedules';

/**
 * Brings the job of one record in line with what was picked: creates, moves or cancels it.
 * A failed job is cancelled and made again, which runs it anew.
 */
export async function saveSchedule({ type, targetId, portal, current, runAt }: ScheduleChange) {
  const base = portal ? PORTAL : OFFICE;
  const waiting = current?.status === 'pending';
  if (waiting && runAt) {
    if (new Date(runAt).getTime() === new Date(current.runAt).getTime()) return;
    await apiClient(`${base}/${current.id}`, { method: 'PATCH', body: JSON.stringify({ runAt }) });
    return;
  }
  if (current && current.status !== 'processing') {
    await apiClient(`${base}/${current.id}`, { method: 'DELETE' });
  }
  if (runAt) {
    await apiClient(base, { method: 'POST', body: JSON.stringify({ type, targetId, runAt }) });
  }
}
