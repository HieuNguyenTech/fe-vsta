import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { createVideo, deleteVideo, getVideos, updateVideo, uploadVideoFile } from './service';
import type { VideoPayload } from './types';

export const videoQueries = {
  all: () => ['videos'] as const,
  list: () => queryOptions({ queryKey: videoQueries.all(), queryFn: getVideos })
};

export const videoMutations = {
  create: () => mutationOptions({ mutationFn: (data: VideoPayload) => createVideo(data) }),
  update: () =>
    mutationOptions({
      mutationFn: ({ id, values }: { id: string; values: VideoPayload }) => updateVideo(id, values)
    }),
  delete: () => mutationOptions({ mutationFn: (id: string) => deleteVideo(id) }),
  upload: () =>
    mutationOptions({
      mutationFn: ({ file, onProgress }: { file: File; onProgress?: (share: number) => void }) =>
        uploadVideoFile(file, onProgress)
    })
};
