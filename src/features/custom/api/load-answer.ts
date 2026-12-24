import { loadData, LoadError, type RecipeRequest } from '@mue/widget-kit/recipe';

import { keepAnswer, readAnswer, type Answer } from '@/features/custom/api/answers';

const RETRY_AFTER = 5 * 60_000;

type Options = {
  signal?: AbortSignal;
  offline?: boolean;
  onKept?: (answer: Answer) => void;
};

export const dueAt = ({ fetched, tried, error }: Answer, every: number) => {
  return error ? tried + Math.min(RETRY_AFTER, every) : fetched + every;
};

const isDue = (answer: Answer, every: number, now = Date.now()) => {
  return now >= dueAt(answer, every) || answer.tried > now;
};

const alone = <T>(url: string, action: () => Promise<T>): Promise<T> => {
  return navigator.locks
    ? (navigator.locks.request(`mue-widget:${url}`, action) as Promise<T>)
    : action();
};

export async function loadAnswer(
  { url, every }: Pick<RecipeRequest, 'url' | 'every'>,
  { signal, offline, onKept }: Options = {},
): Promise<Answer | null> {
  const kept = await readAnswer(url);

  if (offline || (kept && !isDue(kept, every))) {
    return kept ?? null;
  }

  if (kept) {
    onKept?.(kept);
  }

  return alone(url, async () => {
    const latest = await readAnswer(url);

    if (latest && !isDue(latest, every)) {
      return latest;
    }

    const now = Date.now();

    try {
      const value = await loadData(url, { signal });

      return await keepAnswer({ url, value, fetched: now, tried: now });
    } catch (error) {
      if (signal?.aborted) {
        throw error;
      }

      const code = error instanceof LoadError ? error.code : 'offline';

      return keepAnswer({ fetched: 0, ...latest, url, tried: now, error: code });
    }
  });
}
