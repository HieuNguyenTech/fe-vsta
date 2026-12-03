import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { getCouncil, saveCouncil, uploadExpertAvatar } from './service';
import type { CouncilPayload } from './types';

export const councilQueries = {
  all: () => ['council'] as const,
  detail: () => queryOptions({ queryKey: councilQueries.all(), queryFn: getCouncil })
};

export const councilMutations = {
  save: () => mutationOptions({ mutationFn: (values: CouncilPayload) => saveCouncil(values) }),
  uploadAvatar: () => mutationOptions({ mutationFn: (file: File) => uploadExpertAvatar(file) })
};
