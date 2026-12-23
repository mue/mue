import { getRawSetting, setRawSetting } from '@/lib/settings';
export function readList<T>(key: string, label: string): T[] {
  try {
    const raw = getRawSetting(key);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    console.warn(`Failed to parse ${label}. Resetting to []`, e);
    return [];
  }
}

export function writeList(key: string, label: string, data: unknown) {
  try {
    if (!Array.isArray(data)) throw new Error(`${label} data must be an array`);
    setRawSetting(key, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error(`Failed to write ${label}:`, e);
    return false;
  }
}
