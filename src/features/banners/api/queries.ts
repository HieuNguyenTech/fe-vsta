import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createBanner,
  deleteBanner,
  getBanners,
  reorderBanners,
  updateBanner,
  uploadBannerImage
} from './service';
import type { Banner, BannerPayload } from './types';

export const bannerQueries = {
  all: () => ['banners'] as const,
  list: () => queryOptions({ queryKey: bannerQueries.all(), queryFn: getBanners })
};

export const bannerMutations = {
  create: () => mutationOptions({ mutationFn: (data: BannerPayload) => createBanner(data) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: BannerPayload }) =>
        updateBanner(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteBanner(id) }),
  reorder: () => mutationOptions({ mutationFn: (banners: Banner[]) => reorderBanners(banners) }),
  upload: () => mutationOptions({ mutationFn: (file: File) => uploadBannerImage(file) })
};
