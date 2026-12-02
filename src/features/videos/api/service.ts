import { apiClient, type ApiResponse } from '@/lib/api-client';
import type { Video, VideoPayload } from './types';

const VIDEOS = '/association/videos';

export {
  MAX_LARGE_FILE_SIZE as MAX_VIDEO_SIZE,
  uploadLargeFile as uploadVideoFile
} from '@/lib/upload-large-file';

export async function getVideos() {
  return (await apiClient<ApiResponse<Video[]>>(VIDEOS)).data;
}

export async function createVideo(payload: VideoPayload) {
  return apiClient(VIDEOS, { method: 'POST', body: JSON.stringify(payload) });
}

export async function updateVideo(id: string, payload: VideoPayload) {
  return apiClient(`${VIDEOS}/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
}

export async function deleteVideo(id: string) {
  return apiClient(`${VIDEOS}/${id}`, { method: 'DELETE' });
}
