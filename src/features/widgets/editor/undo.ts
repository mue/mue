import { createStore } from 'zustand/vanilla';

import { settingsStore, type Settings } from '@/lib/settings';

const SECTIONS = [
  'widgets',
  'search',
  'greeting',
  'time',
  'date',
  'quicklinks',
  'quote',
  'message',
  'weather',
] as const satisfies (keyof Settings)[];

type Snapshot = Pick<Settings, (typeof SECTIONS)[number]>;

const LIMIT = 100;

const snapshotOf = (state: Settings) => {
  return Object.fromEntries(SECTIONS.map((section) => [section, state[section]])) as Snapshot;
};

export function createUndo() {
  const steps = createStore(() => ({ past: [] as Snapshot[], future: [] as Snapshot[] }));

  let recording = false;
  let recorded = false;
  let restoring = false;

  const restore = (snapshot: Snapshot) => {
    restoring = true;
    settingsStore.setState(snapshot);
    restoring = false;
    recorded = false;
  };

  const startStep = () => {
    recorded = false;
  };

  return {
    steps,
    startStep,
    record(on: boolean) {
      recording = on;
      startStep();
    },
    run<T>(action: () => T): T {
      const before = recording;

      recording = true;
      startStep();
      const result = action();

      recording = before;
      return result;
    },
    amend(action: () => void) {
      const before = { recording, recorded };

      recording = true;
      recorded = true;
      action();
      ({ recording, recorded } = before);
    },
    watch() {
      return settingsStore.subscribe((state, previous) => {
        if (restoring || SECTIONS.every((section) => state[section] === previous[section])) {
          return;
        }

        if (!recording) {
          steps.setState({ past: [], future: [] });
          return;
        }

        if (!recorded) {
          const past = [...steps.getState().past, snapshotOf(previous)].slice(-LIMIT);

          steps.setState({ past, future: [] });
          recorded = true;
        }
      });
    },
    undo() {
      const { past, future } = steps.getState();
      const last = past.at(-1);

      if (last) {
        steps.setState({
          past: past.slice(0, -1),
          future: [...future, snapshotOf(settingsStore.getState())],
        });

        restore(last);
      }
    },
    redo() {
      const { past, future } = steps.getState();
      const next = future.at(-1);

      if (next) {
        steps.setState({
          past: [...past, snapshotOf(settingsStore.getState())],
          future: future.slice(0, -1),
        });

        restore(next);
      }
    },
  };
}

export type Undo = ReturnType<typeof createUndo>;

export const widgetUndo = createUndo();
