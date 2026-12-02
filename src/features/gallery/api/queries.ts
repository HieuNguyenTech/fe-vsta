import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createGalleryImage,
  deleteGalleryImage,
  getGalleryImages,
  updateGalleryImage,
  uploadGalleryImage
} from './service';
import type { GalleryImagePayload } from './types';

export const galleryQueries = {
  all: () => ['gallery'] as const,
  list: () => queryOptions({ queryKey: galleryQueries.all(), queryFn: getGalleryImages })
};

export const galleryMutations = {
  create: () =>
    mutationOptions({
      mutationFn: (data: GalleryImagePayload) => createGalleryImage(data)
    }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: GalleryImagePayload }) =>
        updateGalleryImage(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteGalleryImage(id) }),
  upload: () => mutationOptions({ mutationFn: (file: File) => uploadGalleryImage(file) })
};
