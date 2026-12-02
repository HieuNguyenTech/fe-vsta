import * as z from 'zod';

type Messages = { required: string; tooLong: string };

// The same limits as the backend's DTOs.
export function createProductCategorySchema(messages: Messages) {
  return z.object({
    name: z.string().trim().min(1, messages.required).max(150, messages.tooLong),
    description: z.string().trim().max(2000, messages.tooLong)
  });
}

export type ProductCategoryValues = z.infer<ReturnType<typeof createProductCategorySchema>>;
