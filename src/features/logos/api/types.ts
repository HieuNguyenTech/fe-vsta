/** `carousel`: the home page strip. `link`: a titled card linking to another portal. */
export type LogoKind = 'carousel' | 'link';

export type Logo = {
  id: string;
  name: string;
  imageUrl: string;
  linkUrl?: string | null;
  order: number;
  kind: LogoKind;
};

export type LogoPayload = Omit<Logo, 'id'>;
