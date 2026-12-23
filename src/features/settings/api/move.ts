import { setDefaultSettings } from '@/features/settings/api/default';

export function moveSettings() {
  const keys = Object.keys(localStorage);
  if (keys.length === 0) {
    setDefaultSettings();
    return;
  }

  const settings = keys.map((key) => [key, localStorage.getItem(key) ?? ''] as const);

  localStorage.clear();
  setDefaultSettings();

  for (const [key, value] of settings) localStorage.setItem(key, value);
}
