import { mutationOptions } from '@tanstack/react-query';
import { saveSchedule } from './service';
import type { ScheduleChange } from './types';

export const publishingMutations = {
  save: () => mutationOptions({ mutationFn: (change: ScheduleChange) => saveSchedule(change) })
};
