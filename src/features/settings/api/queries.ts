import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  getSettings,
  saveContactSettings,
  saveMailSettings,
  saveSiteSettings,
  sendTestMail
} from './service';

export const settingsQueries = {
  all: () => ['settings'] as const,
  detail: () => queryOptions({ queryKey: settingsQueries.all(), queryFn: getSettings })
};

export const settingsMutations = {
  contact: () => mutationOptions({ mutationFn: saveContactSettings }),
  site: () => mutationOptions({ mutationFn: saveSiteSettings }),
  mail: () => mutationOptions({ mutationFn: saveMailSettings }),
  testMail: () => mutationOptions({ mutationFn: sendTestMail })
};
