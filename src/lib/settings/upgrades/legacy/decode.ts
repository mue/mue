import { FREQUENCY_INTERVALS, type Frequency } from '@/lib/frequency-manager';
import { parse, parseList } from '@/lib/settings/upgrades/legacy/parse';

export function decode(fallback: unknown, raw: string): unknown {
  if (typeof fallback === 'boolean') {
    return raw === 'true' || (raw !== 'false' && fallback);
  }

  if (typeof fallback === 'number') {
    const value = raw.trim() ? Number(raw) : NaN;

    return Number.isFinite(value) ? value : fallback;
  }

  if (typeof fallback === 'string') {
    return raw;
  }

  return Array.isArray(fallback) ? parseList(raw, fallback) : parse(raw, fallback);
}

export function frequencyOf(raw: string): Frequency {
  const interval = Number(raw) || 0;
  const slowestFirst = Object.entries(FREQUENCY_INTERVALS).toReversed();
  const [name] = slowestFirst.find(([, time]) => interval >= time) ?? ['refresh'];

  return name as Frequency;
}

export function assign(target: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split('.');
  const last = keys.pop()!;
  let node = target;

  for (const key of keys) {
    node = (node[key] ??= {}) as Record<string, unknown>;
  }

  node[last] = value;
}
