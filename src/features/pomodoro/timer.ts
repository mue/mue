export type Phase = 'work' | 'short_break' | 'long_break';

export type Timer = {
  phase: Phase;
  done: number;
  endsAt: number | null;
  left: number | null;
};

export type Plan = {
  work: number;
  shortBreak: number;
  longBreak: number;
  rounds: number;
  autoStart: boolean;
};

const MINUTE = 60_000;
const LATE = 2 * MINUTE;

export const newTimer: Timer = { phase: 'work', done: 0, endsAt: null, left: null };

const lengthOf = (phase: Phase, { work, shortBreak, longBreak }: Plan) => {
  return { work, short_break: shortBreak, long_break: longBreak }[phase] * MINUTE;
};

export const timeLeft = (timer: Timer, plan: Plan, now: number) => {
  return timer.endsAt === null
    ? (timer.left ?? lengthOf(timer.phase, plan))
    : Math.max(0, timer.endsAt - now);
};

export const start = (timer: Timer, plan: Plan, now: number): Timer => {
  return { ...timer, endsAt: now + timeLeft(timer, plan, now), left: null };
};

export const pause = (timer: Timer, plan: Plan, now: number): Timer => {
  return { ...timer, endsAt: null, left: timeLeft(timer, plan, now) };
};

function nextPhase({ phase, done }: Timer, { rounds }: Plan): Timer {
  if (phase !== 'work') {
    return { ...newTimer, done: phase === 'long_break' ? 0 : done };
  }

  const finished = done + 1;

  return {
    ...newTimer,
    phase: finished >= rounds ? 'long_break' : 'short_break',
    done: finished,
  };
}

export function skip(timer: Timer, plan: Plan, now: number) {
  const next = nextPhase(timer, plan);

  return timer.endsAt === null ? next : start(next, plan, now);
}

export const isOver = ({ endsAt }: Timer, now: number) => endsAt !== null && now >= endsAt;

export const isLate = ({ endsAt }: Timer, now: number) => endsAt !== null && now - endsAt > LATE;

export function finish(timer: Timer, plan: Plan, now: number) {
  const next = nextPhase(timer, plan);

  return plan.autoStart && !isLate(timer, now) ? start(next, plan, now) : next;
}

export function clockText(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
