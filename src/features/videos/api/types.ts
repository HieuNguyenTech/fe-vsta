import type { VideoType } from '../video-types';

export type Video = {
  id: string;
  title: string;
  description: string;
  type: VideoType;
  duration: string;
  videoUrl: string;
  order: number;
};

export type VideoPayload = Omit<Video, 'id'>;
