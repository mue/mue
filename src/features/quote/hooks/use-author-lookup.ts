import { useQuery } from '@tanstack/react-query';
import { useDebounce } from 'use-debounce';

import { useOffline } from '@/hooks/use-offline';
import { useLanguage } from '@/lib/i18n';

import { findPeople, lookUpInTurn } from '@/features/quote/api/wikidata-author-fetcher';
import { JUST_A_NAME, type CustomQuote } from '@/features/quote/settings';

const TYPING = 800;

const useShortLanguage = () => useLanguage().split('-')[0]!;

export function useAuthorLookup({ author, person }: CustomQuote) {
  const language = useShortLanguage();
  const offline = useOffline();
  const [name] = useDebounce(author.trim(), TYPING);

  const settled = name === author.trim();
  const wanted = !offline && name !== '' && person !== JUST_A_NAME;

  const { data, isFetching, isError } = useQuery({
    queryKey: ['quote', 'person', name, person, language],
    queryFn: () => lookUpInTurn(name, language, person),
    enabled: wanted && settled,
    staleTime: Infinity,
  });

  return {
    found: settled && wanted ? data : undefined,
    looking: wanted && (!settled || isFetching),
    failed: wanted && isError,
  };
}

export function usePeople(author: string, open: boolean) {
  const language = useShortLanguage();

  return useQuery({
    queryKey: ['quote', 'people', author, language],
    queryFn: () => findPeople(author, language),
    enabled: open && author !== '',
    staleTime: Infinity,
  });
}
