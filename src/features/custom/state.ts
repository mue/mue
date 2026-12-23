import { createPersistedStore } from '@/lib/storage/persisted';

export const customState = createPersistedStore('state:custom', {
  heights: {} as Record<string, number>,
});

export function rememberHeight(id: string, height: number) {
  const { heights } = customState.getState();

  if (heights[id] !== height) {
    customState.setState({ heights: { ...heights, [id]: height } });
  }
}
