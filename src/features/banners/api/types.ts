export type Banner = {
  id: string;
  imageUrl: string;
  order: number;
};

export type BannerPayload = Omit<Banner, 'id'>;
