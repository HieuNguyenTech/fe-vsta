'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useDashboardI18n } from '@/i18n/dashboard/provider';
import { settingsQueries } from '../api/queries';

/** What follows the saving of a section. */
export function useSaveHandlers() {
  const { t } = useDashboardI18n();
  const queryClient = useQueryClient();
  const router = useRouter();

  return {
    onSuccess: () => {
      toast.success(t.settings.saved);
      // The pages of the website rendered before show the old values.
      router.refresh();
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: settingsQueries.all() })
  };
}
