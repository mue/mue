import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

const toast = vi.hoisted(() => ({ info: vi.fn(), getToasts: vi.fn(() => [] as unknown[]) }));

vi.mock('@/lib/toast', () => ({ toast }));

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

async function load(values: Record<string, string> = {}) {
  vi.resetModules();
  fakeBrowser.reset();
  localStorage.clear();

  for (const [key, value] of Object.entries(values)) {
    localStorage.setItem(key, value);
  }

  const { initSettings } = await import('@/lib/settings/init');
  const { statsStore } = await import('@/features/stats/api/store');

  await initSettings();

  const stats = await import('@/features/stats/api/stats');

  return { ...stats, statsStore };
}

beforeEach(() => toast.info.mockClear());

describe('stats', () => {
  it('counts events by type and slug', async () => {
    const { postEvent, statsStore } = await load();

    postEvent('feature', 'Voice search');
    postEvent('feature', 'Voice search');
    postEvent('marketplace', 'Install');

    expect(statsStore.getState().data).toEqual({
      feature: { 'voice-search': 2 },
      marketplace: { install: 1 },
    });
  });

  it('records nothing when stats are off', async () => {
    const { postEvent, tabLoad, statsStore } = await load();
    const { setSetting } = await import('@/lib/settings');

    setSetting('stats.recording', false);
    postEvent('feature', 'Voice search');
    tabLoad();

    expect(statsStore.getState().data).toEqual({});
  });

  it('keeps recording for people from 7.x, where stats was off by default', async () => {
    const { tabLoad, statsStore } = await load({ showWelcome: 'false', stats: 'false' });

    tabLoad();
    expect(statsStore.getState().data).toEqual({ 'tabs-opened': 1 });
  });

  it('keeps counts from existing 7.x data', async () => {
    const { tabLoad, statsStore } = await load({
      showWelcome: 'false',
      statsData: '{"tabs-opened":9,"feature":{"search":3}}',
    });

    tabLoad();
    await settle();
    expect(statsStore.getState().data).toEqual({ 'tabs-opened': 10, feature: { search: 3 } });
    expect(statsStore.getState().achievements).toEqual(['tentabs']);
    expect(statsStore.getState().achievementTimestamps.tentabs).toBeTypeOf('number');
    await vi.waitFor(() => expect(toast.info).toHaveBeenCalledTimes(1), 3000);
  });

  it('waits for other messages before announcing an achievement', async () => {
    const { tabLoad } = await load({ showWelcome: 'false', statsData: '{"tabs-opened":9}' });

    vi.useFakeTimers();
    toast.getToasts.mockReturnValue([{ id: 'added' }]);
    tabLoad();

    await vi.advanceTimersByTimeAsync(5000);
    expect(toast.info).not.toHaveBeenCalled();

    toast.getToasts.mockReturnValue([]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(toast.info).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });

  it('unlocks each achievement once', async () => {
    const { tabLoad, statsStore } = await load({
      showWelcome: 'false',
      statsData: '{"tabs-opened":20}',
      achievements: '["tentabs"]',
    });

    tabLoad();
    await settle();
    expect(statsStore.getState().achievements).toEqual(['tentabs']);
    expect(toast.info).not.toHaveBeenCalled();
  });

  it('announces nothing during the welcome flow', async () => {
    const { tabLoad, statsStore } = await load({
      showWelcome: 'true',
      statsData: '{"tabs-opened":9}',
    });

    tabLoad();
    await settle();
    expect(statsStore.getState().achievements).toEqual([]);
    expect(toast.info).not.toHaveBeenCalled();
  });
});
