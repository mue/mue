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
  'notes',
  'todo',
  'countdown',
  'pomodoro',
  'news',
  'refresh',
  'maximise',
  'settingsButton',
] as const satisfies (keyof Settings)[];

type Snapshot = Pick<Settings, (typeof SECTIONS)[number]>;

const LIMIT = 100;

const changed = (state: Settings, previous: Settings) => {
  return SECTIONS.some(
    (section) =>
      state[section] !== previous[section] &&
      JSON.stringify(state[section]) !== JSON.stringify(previous[section]),
  );
};

const snapshotOf = (state: Settings) => {
  return Object.fromEntries(SECTIONS.map((section) => [section, state[section]])) as Snapshot;
};

export function createUndo() {
  const steps = createStore(() => ({
    past: [] as Snapshot[],
    future: [] as Snapshot[],
    recent: 0,
  }));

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

  const forgetRecent = ({ button, ctrlKey, target }: PointerEvent) => {
    const inMenu = target instanceof Element && target.closest('[role="menu"]');

    if (button === 0 && !ctrlKey && !inMenu) {
      steps.setState({ recent: 0 });
    }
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
      window.addEventListener('pointerdown', forgetRecent, true);

      const unsubscribe = settingsStore.subscribe((state, previous) => {
        if (restoring || !changed(state, previous)) {
          return;
        }

        if (!recording) {
          steps.setState({ past: [], future: [], recent: 0 });
          return;
        }

        if (!recorded) {
          const { past, recent } = steps.getState();

          steps.setState({
            past: [...past, snapshotOf(previous)].slice(-LIMIT),
            future: [],
            recent: recent + 1,
          });

          recorded = true;
        }
      });

      return () => {
        window.removeEventListener('pointerdown', forgetRecent, true);
        unsubscribe();
      };
    },
    undo() {
      const { past, future, recent } = steps.getState();
      const last = past.at(-1);

      if (last) {
        steps.setState({
          past: past.slice(0, -1),
          future: [...future, snapshotOf(settingsStore.getState())],
          recent: Math.max(0, recent - 1),
        });

        restore(last);
      }
    },
    redo() {
      const { past, future, recent } = steps.getState();
      const next = future.at(-1);

      if (next) {
        steps.setState({
          past: [...past, snapshotOf(settingsStore.getState())],
          future: future.slice(0, -1),
          recent: recent + 1,
        });

        restore(next);
      }
    },
  };
}

export type Undo = ReturnType<typeof createUndo>;

export const widgetUndo = createUndo();
