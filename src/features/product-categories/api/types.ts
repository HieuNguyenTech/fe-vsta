export type ProductCategory = {
  id: string;
  name: string;
  description?: string;
  /** Products of every status. */
  productCount?: number;
};

export type ProductCategoryPayload = {
  name: string;
  description: string;
};
