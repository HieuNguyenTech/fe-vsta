import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { getOwnProfile, saveOwnProfile } from './service';

export const portalQueries = {
  all: () => ['member-portal'] as const,
  profile: () => queryOptions({ queryKey: portalQueries.all(), queryFn: getOwnProfile })
};

export const portalMutations = {
  saveProfile: () => mutationOptions({ mutationFn: saveOwnProfile })
};
