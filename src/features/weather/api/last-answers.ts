import { createPersistedStore } from '@/lib/storage/persisted';

type Answer = { data: unknown; at: number };

const RECENT = 60 * 60 * 1000;
const MOST_ANSWERS = 10;

const weatherState = createPersistedStore('state:weather', {
  answers: {} as Record<string, Answer>,
});

function recentAnswer(key: unknown[]) {
  const answer = weatherState.getState().answers[JSON.stringify(key)];

  return answer && Date.now() - answer.at < RECENT ? answer : undefined;
}

export function lastAnswer<T>(key: unknown[]) {
  return {
    initialData: () => recentAnswer(key)?.data as T | undefined,
    initialDataUpdatedAt: () => recentAnswer(key)?.at,
  };
}

export async function keepLast<T>(
  key: unknown[],
  request: Promise<T>,
  worthKeeping: (data: T) => boolean = () => true,
) {
  const data = await request;

  if (!worthKeeping(data)) {
    return (recentAnswer(key)?.data as T | undefined) ?? data;
  }

  weatherState.setState(({ answers }) => {
    const newestFirst = Object.entries({
      ...answers,
      [JSON.stringify(key)]: { data, at: Date.now() },
    }).toSorted(([, a], [, b]) => b.at - a.at);

    return { answers: Object.fromEntries(newestFirst.slice(0, MOST_ANSWERS)) };
  });

  return data;
}
