import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

const remote = () => fakeBrowser.storage.sync.get(null);
const settle = async () => {
  await vi.advanceTimersByTimeAsync(2500);
  await vi.advanceTimersByTimeAsync(0);
};

async function start(local: Record<string, string>, synced: Record<string, string> = {}) {
  for (const [key, value] of Object.entries(local)) localStorage.setItem(key, value);
  await fakeBrowser.storage.sync.set(synced);
  vi.resetModules();
  const settings = await import('@/lib/settings');
  await settings.initSettings();
  await settings.startSync();
  return settings;
}

beforeEach(() => {
  vi.useFakeTimers();
  fakeBrowser.reset();
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('settings sync', () => {
  it('does nothing until it is turned on', async () => {
    const settings = await start({ theme: 'dark' });
    settings.setRawSetting('theme', 'light');
    await settle();
    expect(await remote()).toEqual({});
  });

  it('uploads this device when nothing has been synced yet, skipping local-only settings', async () => {
    const settings = await start({ theme: 'dark', installed: '[]', zoomClock: '120' });
    settings.setRawSetting('syncSettings', 'true');
    await settle();
    expect(await remote()).toEqual({ 'sync:theme': 'dark', 'sync:zoomClock': '120' });
  });

  it('adopts settings synced from another device when turned on', async () => {
    const settings = await start({ theme: 'dark', zoomClock: '120' }, { 'sync:theme': 'light' });
    settings.setRawSetting('syncSettings', 'true');
    await settle();
    expect(settings.settingsStore.getState().raw.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
    expect(await remote()).toEqual({ 'sync:theme': 'light', 'sync:zoomClock': '120' });
  });

  it('sends local changes and receives remote ones without echoing them back', async () => {
    const settings = await start({ syncSettings: 'true', theme: 'dark' }, { 'sync:theme': 'dark' });
    const set = vi.spyOn(fakeBrowser.storage.sync, 'set');

    settings.setRawSetting('theme', 'light');
    await settle();
    expect(await remote()).toEqual({ 'sync:theme': 'light' });

    set.mockClear();
    await fakeBrowser.storage.sync.set({ 'sync:theme': 'dark', 'sync:installed': '["x"]' });
    await settle();
    expect(settings.settingsStore.getState().raw.theme).toBe('dark');
    expect(settings.settingsStore.getState().raw.installed).toBeUndefined();
    expect(set).toHaveBeenCalledTimes(1);
  });

  it('does not wipe other devices when this one is reset', async () => {
    const settings = await start({ syncSettings: 'true', theme: 'dark' }, { 'sync:theme': 'dark' });
    settings.clearSettings();
    await settle();
    expect(await remote()).toEqual({ 'sync:theme': 'dark' });
  });
});
