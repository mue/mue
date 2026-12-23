import { getRawSetting, setRawSetting } from '@/lib/settings';
export const FREQUENCY_INTERVALS = {
  refresh: 0,
  minute: 60 * 1000,
  thirty: 30 * 60 * 1000,
  hour: 60 * 60 * 1000,
  day: 24 * 60 * 60 * 1000,
};

export type Frequency = keyof typeof FREQUENCY_INTERVALS;
export type FrequencyType = 'background' | 'quote';

const section = 'modals.main.settings.sections.background.frequency';
export const FREQUENCY_OPTIONS = (Object.keys(FREQUENCY_INTERVALS) as Frequency[]).map((value) => ({
  value,
  text: `${section}.${value}` as const,
}));

const MAX_ELAPSED = 7 * FREQUENCY_INTERVALS.day;

const frequencyOf = (type: FrequencyType) =>
  (getRawSetting(`${type}Frequency`) || 'refresh') as Frequency;

export function resetStartTime(type: FrequencyType) {
  setRawSetting(`${type}StartTime`, String(Date.now()));
}

export function shouldUpdateByFrequency(type: FrequencyType) {
  const frequency = frequencyOf(type);
  if (frequency === 'refresh') return true;

  const startTime = getRawSetting(`${type}StartTime`);
  const elapsed = startTime ? Date.now() - parseInt(startTime, 10) : NaN;

  if (!startTime || elapsed < 0 || elapsed > MAX_ELAPSED) {
    resetStartTime(type);
    return true;
  }

  return elapsed >= FREQUENCY_INTERVALS[frequency];
}

export function getTimeUntilUpdate(type: FrequencyType) {
  const frequency = frequencyOf(type);
  if (frequency === 'refresh') return 0;

  const startTime = parseInt(getRawSetting(`${type}StartTime`) ?? '', 10);
  if (!startTime) return 0;

  return Math.max(0, FREQUENCY_INTERVALS[frequency] - (Date.now() - startTime));
}
