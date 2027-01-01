import { useEffect, useEffectEvent } from 'react';
import { useStore } from 'zustand';

import { useAlignedNow } from '@/hooks/use-zoned-now';
import { useT } from '@/lib/i18n';
import { useSetting, useWidgetScope } from '@/lib/settings';
import { toast } from '@/lib/toast';

import { chime } from '@/features/pomodoro/chime';
import { pomodoroState, setTimer, timerOf, toggleTimer } from '@/features/pomodoro/state';
import { finish, isLate, isOver, newTimer, skip, timeLeft } from '@/features/pomodoro/timer';
import { postEvent } from '@/features/stats/api/stats';

export function usePomodoro(preview: boolean) {
  const t = useT();
  const id = useWidgetScope() ?? 'pomodoro';
  const timer = useStore(pomodoroState, (state) => timerOf(state, id));
  const sound = useSetting('pomodoro.sound');

  const plan = {
    work: useSetting('pomodoro.work'),
    shortBreak: useSetting('pomodoro.shortBreak'),
    longBreak: useSetting('pomodoro.longBreak'),
    rounds: useSetting('pomodoro.rounds'),
    autoStart: useSetting('pomodoro.autoStart'),
  };

  const now = useAlignedNow(1000, { whileHidden: true }).getTime();
  const running = timer.endsAt !== null;
  const over = !preview && isOver(timer, now);

  const endPhase = useEffectEvent(() => {
    const time = Date.now();

    setTimer(id, finish(timer, plan, time));

    if (timer.phase === 'work') {
      postEvent('pomodoro', 'Finished', { minutes: plan.work, endedAt: timer.endsAt! });
    }

    if (isLate(timer, time)) {
      return;
    }

    toast(t(`pomodoro.widget.finished.${timer.phase === 'work' ? 'work' : 'break'}`));

    if (sound) {
      chime();
    }
  });

  useEffect(() => {
    if (over) {
      endPhase();
    }
  }, [over]);

  return {
    phase: timer.phase,
    done: timer.done,
    rounds: plan.rounds,
    running,
    left: timeLeft(timer, plan, now),
    toggle: () => toggleTimer(id),
    skip: () => setTimer(id, skip(timer, plan, Date.now())),
    restart: () => setTimer(id, newTimer),
  };
}
