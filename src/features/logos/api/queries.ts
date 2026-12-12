import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createLogo,
  deleteLogo,
  getLogos,
  reorderLogos,
  updateLogo,
  uploadLogoImage
} from './service';
import type { Logo, LogoKind, LogoPayload } from './types';

export const logoQueries = {
  all: () => ['logos'] as const,
  list: (kind: LogoKind = 'carousel') =>
    queryOptions({
      queryKey: [...logoQueries.all(), kind] as const,
      queryFn: () => getLogos(kind)
    })
};

export const logoMutations = {
  create: () => mutationOptions({ mutationFn: (data: LogoPayload) => createLogo(data) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: LogoPayload }) => updateLogo(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteLogo(id) }),
  reorder: () => mutationOptions({ mutationFn: (logos: Logo[]) => reorderLogos(logos) }),
  upload: () => mutationOptions({ mutationFn: (file: File) => uploadLogoImage(file) })
};
