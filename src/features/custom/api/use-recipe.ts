import {
  buildRequests,
  evaluateRecipe,
  saveValue,
  usesSeconds,
  type Recipe,
  type RecipeRequest,
  type SavedEntries,
  type SavedValue,
} from '@mue/widget-kit/recipe';
import { useQueries } from '@tanstack/react-query';

import { useOffline } from '@/hooks/use-offline';
import { useAlignedNow } from '@/hooks/use-zoned-now';
import { useLanguage } from '@/lib/i18n';
import { queryClient } from '@/lib/query';
import { useSetting } from '@/lib/settings';

import type { Answer } from '@/features/custom/api/answers';
import { dueAt, loadAnswer } from '@/features/custom/api/load-answer';

const MINUTE = 60_000;
const SECOND = 1000;
const SOONEST = 1000;
const VISIT = Math.floor(Math.random() * 1_000_000);
const NOTHING_SAVED: SavedEntries = {};

const siteOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

export function useRecipe(
  recipe: Recipe,
  options: Record<string, unknown>,
  saved: SavedEntries = NOTHING_SAVED,
) {
  const offline = useOffline();
  const language = useLanguage();
  const zone = useSetting('app.timezone');
  const hour12 = useSetting('time.format') === 'twelvehour';
  const now = useAlignedNow(usesSeconds(recipe) ? SECOND : MINUTE).getTime();

  const timeZone = zone === 'auto' ? undefined : zone;
  const surroundings = { options, now, language, timeZone, hour12, seed: VISIT };
  const built = buildRequests(recipe, surroundings);

  const requests = built.filter((request): request is RecipeRequest => 'url' in request);
  const missing = built.flatMap((request) => ('missing' in request ? request.missing : []));

  const answers = useQueries({
    queries: requests.map(({ url, every }) => {
      const queryKey = ['custom', url, offline];

      return {
        queryKey,
        queryFn: ({ signal }: { signal: AbortSignal }) => {
          return loadAnswer(
            { url, every },
            {
              signal,
              offline,
              onKept: (kept) => queryClient.setQueryData(queryKey, kept),
            },
          );
        },
        retry: false,
        staleTime: Infinity,
        refetchInterval: ({ state }: { state: { data?: Answer | null } }) => {
          return state.data && !offline
            ? Math.max(SOONEST, dueAt(state.data, every) - Date.now())
            : false;
        },
      };
    }),
  });

  const data = Object.fromEntries(
    requests.flatMap(({ name }, index) => {
      const answer = answers[index]?.data;

      return answer && 'value' in answer ? [[name, answer.value]] : [];
    }),
  );

  const empty = requests.length > 0 && Object.keys(data).length === 0;
  const loading = empty && answers.some(({ isFetching }) => isFetching);
  const failed = requests.find((_, index) => answers[index]?.data?.error);

  const { card, view } = evaluateRecipe(recipe, { ...surroundings, data, saved });

  const save = (current: SavedEntries, key: string, value: SavedValue) => {
    return saveValue(recipe, current, key, value, { now: Date.now(), timeZone });
  };

  return {
    save,
    card,
    view: empty ? null : view,
    loading,
    offline,
    missing: [...new Set(missing)],
    failed: empty && failed ? siteOf(failed.url) : null,
    retry: () => answers.forEach(({ refetch }) => void refetch()),
  };
}
