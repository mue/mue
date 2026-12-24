import { createPersistedStore } from '@/lib/storage/persisted';

export type Seen = Record<string, number>;
export type Agreed = { value: unknown; seen: Seen };
export type Unsent = 'size' | 'waiting';

export const syncState = createPersistedStore(
  'state:sync',
  {
    device: '',
    documents: {} as Record<string, Agreed>,
    settings: {} as Record<string, unknown>,
    folded: {} as Record<string, string>,
    unsent: {} as Record<string, Unsent>,
  },
  { split: true },
);

export function thisDevice() {
  const { device } = syncState.getState();

  if (device) {
    return device;
  }

  const created = Math.random().toString(36).slice(2, 8);

  syncState.setState({ device: created });
  return created;
}

export const forgetAgreed = () => {
  return syncState.setState({ documents: {}, settings: {}, folded: {}, unsent: {} });
};
