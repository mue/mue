import { createPersistedStore } from '@/lib/storage/persisted';

export const customState = createPersistedStore('state:custom', {
  heights: {} as Record<string, number>,
});

const justAdded = new Set<string>();

export const markAdded = (id: string) => justAdded.add(id);
export const takeAdded = (id: string) => justAdded.delete(id);

export function rememberHeight(id: string, height: number) {
  const { heights } = customState.getState();

  if (heights[id] !== height) {
    customState.setState({ heights: { ...heights, [id]: height } });
  }
}
