import { describe, expect, it } from 'vitest';

import {
  clockText,
  finish,
  isOver,
  newTimer,
  pause,
  skip,
  start,
  timeLeft,
} from '@/features/pomodoro/timer';

const MINUTE = 60_000;
const now = 1_000_000;
const plan = { work: 25, shortBreak: 5, longBreak: 15, rounds: 4, autoStart: false };

describe('pomodoro timer', () => {
  it('waits at the full length until it is started', () => {
    expect(timeLeft(newTimer, plan, now)).toBe(25 * MINUTE);
    expect(timeLeft(newTimer, { ...plan, work: 50 }, now)).toBe(50 * MINUTE);
  });

  it('keeps the time left while paused', () => {
    const paused = pause(start(newTimer, plan, now), plan, now + 10 * MINUTE);

    expect(timeLeft(paused, plan, now + 60 * MINUTE)).toBe(15 * MINUTE);

    const resumed = start(paused, plan, now + 60 * MINUTE);

    expect(timeLeft(resumed, plan, now + 61 * MINUTE)).toBe(14 * MINUTE);
  });

  it('is over once the time has passed', () => {
    const running = start(newTimer, plan, now);

    expect(isOver(running, now + 25 * MINUTE - 1)).toBe(false);
    expect(isOver(running, now + 25 * MINUTE)).toBe(true);
    expect(isOver(newTimer, now)).toBe(false);
  });

  it('has a long break after the last round, then starts again', () => {
    const phases = [];
    let timer = newTimer;

    for (let step = 0; step < 9; step += 1) {
      phases.push(timer.phase);
      timer = skip(timer, plan, now);
    }

    expect(phases).toEqual([
      'work',
      'short_break',
      'work',
      'short_break',
      'work',
      'short_break',
      'work',
      'long_break',
      'work',
    ]);

    expect(timer.done).toBe(1);
  });

  it('keeps running when a running phase is skipped', () => {
    expect(skip(start(newTimer, plan, now), plan, now).endsAt).toBe(now + 5 * MINUTE);
    expect(skip(newTimer, plan, now).endsAt).toBeNull();
  });

  it('only carries on by itself when asked and someone is there', () => {
    const running = start(newTimer, plan, now);
    const end = now + 25 * MINUTE;
    const automatic = { ...plan, autoStart: true };

    expect(finish(running, plan, end)).toMatchObject({ phase: 'short_break', endsAt: null });
    expect(finish(running, automatic, end).endsAt).toBe(end + 5 * MINUTE);
    expect(finish(running, automatic, end + 60 * MINUTE).endsAt).toBeNull();
  });

  it('writes the time as minutes and seconds', () => {
    expect(clockText(25 * MINUTE)).toBe('25:00');
    expect(clockText(65_900)).toBe('1:05');
    expect(clockText(90 * MINUTE)).toBe('90:00');
  });
});
