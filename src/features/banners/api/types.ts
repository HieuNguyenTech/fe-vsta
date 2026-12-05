import type { LocalizedText } from '@/features/blog/api/types';

export type BannerButton = {
  text: LocalizedText;
  /** A path of the website (`/...`) or a full http(s) link. */
  url: LocalizedText;
};

export type Banner = {
  id: string;
  imageUrl: string;
  label: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  primaryButton: BannerButton;
  secondaryButton: BannerButton;
  order: number;
};

export type BannerPayload = Omit<Banner, 'id'>;
