export type GalleryImage = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  order: number;
};

export type GalleryImagePayload = Omit<GalleryImage, 'id'>;
