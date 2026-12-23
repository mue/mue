import { useMemo } from 'react';
import { useStore } from 'zustand';
import { decode, encode, type SettingKey, type SettingValue } from '@/lib/settings/schema';
import { setRaw, settingsStore } from '@/lib/settings/store';

export { initSettings, settingsStore } from '@/lib/settings/store';
export { isExtension } from '@/lib/settings/backend';
export { startSync, SYNC_TOGGLE } from '@/lib/settings/sync';
export { schema, type SettingKey, type SettingValue, type StatsData } from '@/lib/settings/schema';

export function getSetting<K extends SettingKey>(key: K): SettingValue<K> {
  return decode(key, settingsStore.getState().raw[key]);
}

export function setSetting<K extends SettingKey>(key: K, value: SettingValue<K>) {
  setRaw({ [key]: encode(key, value) });
}

export function resetSetting(key: SettingKey) {
  setRaw({ [key]: null });
}

export function useSetting<K extends SettingKey>(key: K): SettingValue<K> {
  const raw = useStore(settingsStore, (state) => state.raw[key]);
  return useMemo(() => decode(key, raw), [key, raw]);
}

export function useRawSetting(key: string): string | undefined {
  return useStore(settingsStore, (state) => state.raw[key]);
}

export function getRawSetting(key: string): string | null {
  return settingsStore.getState().raw[key] ?? null;
}

export function setRawSetting(key: string, value: string) {
  setRaw({ [key]: value });
}

export function removeRawSetting(key: string) {
  setRaw({ [key]: null });
}

export function rawSettingKeys(): string[] {
  return Object.keys(settingsStore.getState().raw);
}

export function clearSettings() {
  setRaw(Object.fromEntries(rawSettingKeys().map((key) => [key, null])));
}
