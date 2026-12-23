import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const stored = () => fakeBrowser.storage.local.get(null);

async function load() {
  vi.resetModules();

  const settings = await import('@/lib/settings');
  const { initSettings } = await import('@/lib/settings/init');
  const { appState } = await import('@/lib/app-state');

  await initSettings();
  return { ...settings, appState };
}

beforeEach(() => {
  fakeBrowser.reset();
  localStorage.clear();
});

describe('a fresh install', () => {
  it('starts from the defaults and asks for the default packs', async () => {
    const { getSetting, appState } = await load();

    expect(getSetting('background.brightness')).toBe(90);
    expect(getSetting('time.enabled')).toBe(true);
    expect(appState.getState().defaultPacksPending).toBe(true);
    expect(await stored()).toHaveProperty('settings:app');
  });
});

describe('the settings button', () => {
  const position = (items: { id: string; position: object | null }[], id: string) => {
    return items.find((item) => item.id === id)?.position;
  };

  it('is nearest the corner on a new install and stays there', async () => {
    await load();
    const { getSetting, setSetting } = await load();

    expect(position(getSetting('widgets.items'), 'settingsButton')).toMatchObject({ x: 16 });
    expect(position(getSetting('widgets.items'), 'refresh')).toMatchObject({ x: 67 });

    setSetting('settingsButton.enabled', false);
    await settle();

    const later = await load();

    expect(later.getSetting('settingsButton.enabled')).toBe(false);
    expect(position(later.getSetting('widgets.items'), 'refresh')).toMatchObject({ x: 67 });
  });

  it('is added once for someone who already used Mue, and stays gone', async () => {
    await fakeBrowser.storage.local.set({ 'settings:time': { zoom: 120 } });

    const { getSetting, setSetting } = await load();

    expect(position(getSetting('widgets.items'), 'refresh')).toMatchObject({ x: 16 });
    expect(position(getSetting('widgets.items'), 'settingsButton')).toMatchObject({ x: 118 });
    expect(getSetting('settingsButton.enabled')).toBe(true);

    setSetting('settingsButton.enabled', false);
    await settle();

    const later = await load();

    expect(later.getSetting('settingsButton.enabled')).toBe(false);
  });
});

describe('typed settings', () => {
  it('writes by path and saves each section under its own key', async () => {
    const { getSetting, setSetting, settingsStore } = await load();
    const before = settingsStore.getState();

    setSetting('quote.font.weight', '700');
    await settle();

    expect(getSetting('quote.font')).toEqual({ family: '', weight: '700', style: '' });
    expect(settingsStore.getState().time).toBe(before.time);
    expect((await stored())['settings:quote']).toMatchObject({ font: { weight: '700' } });
  });

  it('resets a value or a whole section to its default', async () => {
    const { getSetting, setSetting, resetSetting, resetSection } = await load();

    setSetting('background.blur', 20);
    setSetting('background.brightness', 50);

    resetSetting('background.blur');
    expect(getSetting('background.blur')).toBe(0);
    expect(getSetting('background.brightness')).toBe(50);

    resetSection('background');
    expect(getSetting('background.brightness')).toBe(90);
  });

  it('ignores stored values of the wrong type', async () => {
    await fakeBrowser.storage.local.set({
      'settings:background': { blur: 'lots', brightness: 70, exclude: 'none' },
    });

    const { getSetting } = await load();

    expect(getSetting('background.blur')).toBe(0);
    expect(getSetting('background.brightness')).toBe(70);
    expect(getSetting('background.exclude')).toEqual([]);
  });

  it('follows changes made in another tab', async () => {
    const { getSetting } = await load();

    await fakeBrowser.storage.local.set({ 'settings:greeting': { name: 'Ada' } });
    await settle();
    expect(getSetting('greeting.name')).toBe('Ada');
    expect(getSetting('greeting.enabled')).toBe(true);
  });
});

describe('upgrading from 7.x', () => {
  it('converts the flat localStorage settings and clears them', async () => {
    localStorage.setItem('blur', '5');
    localStorage.setItem('greetingName', 'Ada');
    localStorage.setItem('weatherType', '3');
    localStorage.setItem('location', 'Paris');
    localStorage.setItem('backgroundType', 'api');
    localStorage.setItem('showWelcome', 'false');

    const { getSetting, appState } = await load();

    expect(getSetting('background.blur')).toBe(5);
    expect(getSetting('greeting.name')).toBe('Ada');
    expect(getSetting('weather.type')).toBe('expanded');
    expect(getSetting('weather.location')).toEqual({ name: 'Paris' });
    expect(getSetting('background.type')).toBe('photo_pack');
    expect(appState.getState().showWelcome).toBe(false);
    expect(localStorage.getItem('blur')).toBeNull();
  });

  it('leaves 8.0 storage alone', async () => {
    await fakeBrowser.storage.local.set({ 'settings:background': { blur: 9 } });
    localStorage.setItem('blur', '1');
    const { getSetting } = await load();

    expect(getSetting('background.blur')).toBe(9);
  });
});
