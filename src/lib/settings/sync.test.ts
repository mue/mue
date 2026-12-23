import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

const remote = () => fakeBrowser.storage.sync.get(null);
const settle = async () => {
  await vi.advanceTimersByTimeAsync(2500);
  await vi.advanceTimersByTimeAsync(0);
};

async function start(local: Record<string, unknown> = {}, synced: Record<string, unknown> = {}) {
  await fakeBrowser.storage.local.set(local);
  await fakeBrowser.storage.sync.set(synced);
  vi.resetModules();

  const settings = await import('@/lib/settings');
  const { initSettings } = await import('@/lib/settings/init');
  const { startSync } = await import('@/lib/settings/sync');

  await initSettings();
  await startSync();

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
    const settings = await start();

    settings.setSetting('app.theme', 'light');
    await settle();
    expect(await remote()).toEqual({});
  });

  it('uploads this device when nothing has been synced yet, skipping local-only settings', async () => {
    const settings = await start({ 'settings:time': { zoom: 120 } });

    settings.setSetting('app.sync', true);
    await settle();

    const synced = await remote();

    expect(synced['sync:time.zoom']).toBe(120);
    expect(synced).not.toHaveProperty('sync:app.sync');
    expect(synced).not.toHaveProperty('sync:experimental.enabled');
  });

  it('adopts settings synced from another device when turned on', async () => {
    const settings = await start(
      { 'settings:app': { theme: 'dark' } },
      { 'sync:app.theme': 'light' },
    );

    settings.setSetting('app.sync', true);
    await settle();
    expect(settings.getSetting('app.theme')).toBe('light');
    expect((await remote())['sync:app.theme']).toBe('light');
  });

  it('sends local changes and receives remote ones without echoing them back', async () => {
    const settings = await start(
      { 'settings:app': { sync: true, theme: 'dark' } },
      { 'sync:app.theme': 'dark' },
    );

    await settle();
    const set = vi.spyOn(fakeBrowser.storage.sync, 'set');

    settings.setSetting('app.theme', 'light');
    await settle();
    expect((await remote())['sync:app.theme']).toBe('light');

    set.mockClear();
    await fakeBrowser.storage.sync.set({ 'sync:app.theme': 'dark' });
    await settle();
    expect(settings.getSetting('app.theme')).toBe('dark');
    expect(set).toHaveBeenCalledTimes(1);
  });

  it('does not wipe other devices when this one is reset', async () => {
    const settings = await start(
      { 'settings:app': { sync: true, theme: 'dark' } },
      { 'sync:app.theme': 'dark' },
    );

    await settle();
    settings.resetSection('app');
    await settle();
    expect((await remote())['sync:app.theme']).toBe('dark');
  });
});
