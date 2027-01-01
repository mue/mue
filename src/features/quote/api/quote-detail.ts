import type { QuoteData } from '@/features/quote/api/quote-loader';

export function quoteDetail({ quote, author, realAuthor, packId }: QuoteData) {
  return {
    quote,
    author: realAuthor === null ? undefined : author,
    pack: packId ?? undefined,
  };
}
