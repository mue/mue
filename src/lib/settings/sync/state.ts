import { createPersistedStore } from '@/lib/storage/persisted';

export type Seen = Record<string, number>;
type Version = { value: unknown; seen: Seen };
export type Agreed = Version & { earlier?: Version[] };
export type Unsent = 'size' | 'waiting';
export type Join = '' | 'new' | 'asking' | 'local' | 'remote';

export const syncState = createPersistedStore(
  'state:sync',
  {
    device: '',
    documents: {} as Record<string, Agreed>,
    settings: {} as Record<string, unknown>,
    folded: {} as Record<string, string>,
    unsent: {} as Record<string, Unsent>,
    join: '' as Join,
    since: 0,
  },
  { split: true },
);

const KEPT = 3;

export function earlierThan(agreed?: Agreed): Version[] {
  if (!agreed) {
    return [];
  }

  const { value, seen, earlier = [] } = agreed;

  return [{ value, seen }, ...earlier].slice(0, KEPT);
}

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
  return syncState.setState({
    documents: {},
    settings: {},
    folded: {},
    unsent: {},
    join: '',
    since: 0,
  });
};

export const chooseSettings = (join: 'local' | 'remote') => syncState.setState({ join });
