import { queryOptions } from '@tanstack/react-query';

import { getAuthorData, knownAuthor } from '@/features/quote/api/quote-loader';

export const authorQuery = (name: string, person?: string) => {
  return queryOptions({
    queryKey: ['quote', 'author', name, person],
    queryFn: () => getAuthorData(name, person),
    initialData: () => knownAuthor(name, person),
    staleTime: Infinity,
  });
};
