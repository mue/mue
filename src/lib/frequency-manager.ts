export const FREQUENCY_INTERVALS = {
  refresh: 0,
  minute: 60 * 1000,
  thirty: 30 * 60 * 1000,
  hour: 60 * 60 * 1000,
  day: 24 * 60 * 60 * 1000,
};

export type Frequency = keyof typeof FREQUENCY_INTERVALS;

export const FREQUENCY_OPTIONS = (Object.keys(FREQUENCY_INTERVALS) as Frequency[]).map((value) => ({
  value,
  text: `common.frequency.options.${value}` as const,
}));

const MAX_ELAPSED = 7 * FREQUENCY_INTERVALS.day;

export function isDue(frequency: Frequency, startTime: number, now = Date.now()) {
  if (frequency === 'refresh') {
    return true;
  }

  const elapsed = now - startTime;

  if (!startTime || elapsed < 0 || elapsed > MAX_ELAPSED) {
    return true;
  }

  return elapsed >= FREQUENCY_INTERVALS[frequency];
}

export function timeUntilDue(frequency: Frequency, startTime: number, now = Date.now()) {
  if (frequency === 'refresh' || !startTime) {
    return 0;
  }

  return Math.max(0, FREQUENCY_INTERVALS[frequency] - (now - startTime));
}
