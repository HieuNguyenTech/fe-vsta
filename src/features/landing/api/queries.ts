import { mutationOptions } from '@tanstack/react-query';
import { subscribeNewsletter } from './service';

export const newsletterMutations = {
  subscribe: () => mutationOptions({ mutationFn: subscribeNewsletter })
};
