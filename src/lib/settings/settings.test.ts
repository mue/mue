import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const stored = () => fakeBrowser.storage.local.get(null);

async function load() {
  vi.resetModules();
  const settings = await import('@/lib/settings');
  await settings.initSettings();
  return settings;
}

beforeEach(() => {
  fakeBrowser.reset();
  localStorage.clear();
});

describe('first run of the new storage', () => {
  it('copies every localStorage value into extension storage', async () => {
    localStorage.setItem('blur', '5');
    localStorage.setItem('quicklinks', '[{"name":"a"}]');

    const { settingsStore } = await load();

    expect(settingsStore.getState().raw).toEqual({ blur: '5', quicklinks: '[{"name":"a"}]' });
    expect(await stored()).toEqual({
      'setting:blur': '5',
      'setting:quicklinks': '[{"name":"a"}]',
      settingsMigrated: true,
    });
  });

  it('marks an empty install as migrated', async () => {
    await load();
    expect(await stored()).toEqual({ settingsMigrated: true });
  });
});

describe('later runs', () => {
  it('treats extension storage as the source of truth and mirrors it to localStorage', async () => {
    await fakeBrowser.storage.local.set({ 'setting:blur': '9', settingsMigrated: true });
    localStorage.setItem('blur', '1');
    localStorage.setItem('stale', 'x');

    const { getSetting } = await load();

    expect(getSetting('blur')).toBe(9);
    expect(localStorage.getItem('blur')).toBe('9');
    expect(localStorage.getItem('stale')).toBeNull();
  });
});

describe('typed settings', () => {
  it('decodes values with fallbacks and encodes writes for legacy readers', async () => {
    const { getSetting, setSetting } = await load();

    expect(getSetting('brightness')).toBe(90);
    expect(getSetting('time')).toBe(true);
    expect(getSetting('order')).toEqual([
      'greeting',
      'time',
      'quicklinks',
      'quote',
      'date',
      'message',
    ]);

    setSetting('time', false);
    setSetting('order', ['quote']);
    await settle();

    expect(localStorage.getItem('time')).toBe('false');
    expect(localStorage.getItem('order')).toBe('["quote"]');
    expect(await stored()).toMatchObject({ 'setting:time': 'false', 'setting:order': '["quote"]' });
  });

  it('falls back when a stored value is corrupt', async () => {
    localStorage.setItem('brightness', 'abc');
    localStorage.setItem('quicklinks', '{not json');
    const { getSetting } = await load();
    expect(getSetting('brightness')).toBe(90);
    expect(getSetting('quicklinks')).toEqual([]);
  });
});

describe('changes from other tabs', () => {
  it('applies them to the store and localStorage', async () => {
    const { getSetting } = await load();

    await fakeBrowser.storage.local.set({ 'setting:blur': '3' });
    await settle();

    expect(getSetting('blur')).toBe(3);
    expect(localStorage.getItem('blur')).toBe('3');
  });

  it('ignores late echoes of this tab’s own writes', async () => {
    const { getSetting, setSetting } = await load();

    setSetting('blur', 1);
    await settle();
    setSetting('blur', 2);
    await settle();
    await settle();

    expect(getSetting('blur')).toBe(2);
    expect(localStorage.getItem('blur')).toBe('2');
  });
});
