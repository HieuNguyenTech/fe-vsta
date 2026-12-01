import type { DashboardDictionary } from '@/i18n/dashboard/config';
import * as z from 'zod';

const MAX_FILE_SIZE = 5_000_000;
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function getProductSchema(t: DashboardDictionary['validation']) {
  return z.object({
    image: z
      .any()
      .refine((files) => files?.length == 1, t.imageRequired)
      .refine((files) => files?.[0]?.size <= MAX_FILE_SIZE, t.imageSize)
      .refine((files) => ACCEPTED_IMAGE_TYPES.includes(files?.[0]?.type), t.imageType),
    name: z.string().min(2, t.productName),
    category: z.string().min(1, t.categoryRequired),
    price: z.number({ message: t.priceRequired }),
    description: z.string().min(10, t.productDescription)
  });
}

export type ProductFormValues = {
  image: File[] | undefined;
  name: string;
  category: string;
  price: number | undefined;
  description: string;
};
