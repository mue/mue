import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

const toast = vi.hoisted(() => ({ info: vi.fn() }));
vi.mock('react-toastify', () => ({ toast }));

const native = {
  setItem: Storage.prototype.setItem,
  removeItem: Storage.prototype.removeItem,
  clear: Storage.prototype.clear,
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

async function load(values: Record<string, string> = {}) {
  vi.resetModules();
  fakeBrowser.reset();
  localStorage.clear();
  for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
  const settings = await import('@/lib/settings');
  await settings.initSettings();
  const stats = await import('@/features/stats/api/stats');
  return { ...settings, ...stats };
}

beforeEach(() => toast.info.mockClear());
afterEach(() => {
  Object.assign(Storage.prototype, native);
});

describe('stats', () => {
  it('counts events by type and slug', async () => {
    const { postEvent, getSetting } = await load();
    postEvent('feature', 'Voice search');
    postEvent('feature', 'Voice search');
    postEvent('marketplace', 'Install');
    expect(getSetting('statsData')).toEqual({
      feature: { 'voice-search': 2 },
      marketplace: { install: 1 },
    });
  });

  it('keeps counts from existing 7.x data', async () => {
    const { tabLoad, getSetting } = await load({
      showWelcome: 'false',
      statsData: '{"tabs-opened":9,"feature":{"search":3}}',
    });
    tabLoad();
    await settle();
    expect(getSetting('statsData')).toEqual({ 'tabs-opened': 10, feature: { search: 3 } });
    expect(getSetting('achievements')).toEqual(['tentabs']);
    expect(getSetting('achievementTimestamps').tentabs).toBeTypeOf('number');
    await vi.waitFor(() => expect(toast.info).toHaveBeenCalledTimes(1));
  });

  it('unlocks each achievement once', async () => {
    const { tabLoad, getSetting } = await load({
      showWelcome: 'false',
      statsData: '{"tabs-opened":20}',
      achievements: '["tentabs"]',
    });
    tabLoad();
    await settle();
    expect(getSetting('achievements')).toEqual(['tentabs']);
    expect(toast.info).not.toHaveBeenCalled();
  });

  it('announces nothing during the welcome flow', async () => {
    const { tabLoad, getSetting } = await load({ statsData: '{"tabs-opened":9}' });
    tabLoad();
    await settle();
    expect(getSetting('achievements')).toEqual([]);
    expect(toast.info).not.toHaveBeenCalled();
  });
});
