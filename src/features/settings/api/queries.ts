import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { getSettings, saveMailSettings, saveWebsiteSettings, sendTestMail } from './service';

export const settingsQueries = {
  all: () => ['settings'] as const,
  detail: () => queryOptions({ queryKey: settingsQueries.all(), queryFn: getSettings })
};

export const settingsMutations = {
  website: () => mutationOptions({ mutationFn: saveWebsiteSettings }),
  mail: () => mutationOptions({ mutationFn: saveMailSettings }),
  testMail: () => mutationOptions({ mutationFn: sendTestMail })
};
