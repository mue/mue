import { getSetting, settingsStore } from '@/lib/settings';
import { createPersistedStore } from '@/lib/storage/persisted';

import { newTimer, pause, start, type Timer } from '@/features/pomodoro/timer';

export const pomodoroState = createPersistedStore('state:pomodoro', {
  timers: {} as Record<string, Timer>,
});

export const timerOf = (state: ReturnType<typeof pomodoroState.getState>, id: string) => {
  return state.timers[id] ?? newTimer;
};

export function setTimer(id: string, timer: Timer) {
  const { items } = settingsStore.getState().widgets;

  pomodoroState.setState(({ timers }) => ({
    timers: {
      ...Object.fromEntries(
        Object.entries(timers).filter(([other]) => items.some((item) => item.id === other)),
      ),
      [id]: timer,
    },
  }));
}

export function toggleTimer(id: string) {
  const timer = timerOf(pomodoroState.getState(), id);

  const plan = {
    work: getSetting('pomodoro.work', id),
    shortBreak: getSetting('pomodoro.shortBreak', id),
    longBreak: getSetting('pomodoro.longBreak', id),
    rounds: getSetting('pomodoro.rounds', id),
    autoStart: getSetting('pomodoro.autoStart', id),
  };

  setTimer(id, (timer.endsAt === null ? start : pause)(timer, plan, Date.now()));
}
