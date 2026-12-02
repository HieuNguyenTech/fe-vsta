export type Logo = {
  id: string;
  name: string;
  imageUrl: string;
  linkUrl?: string | null;
  order: number;
};

export type LogoPayload = Omit<Logo, 'id'>;
