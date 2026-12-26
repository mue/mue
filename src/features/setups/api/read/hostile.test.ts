import { publicSiteOf, readSetup, type Setup } from '@mue/widget-kit/setup';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getSetting, setSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { getLibrary, updateLibrary } from '@/features/marketplace/library';
import { selectQuote } from '@/features/quote/api/quote-loader';
import { startSetup } from '@/features/setups/api/apply/start-setup';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { findWidget, isShown } from '@/features/widgets/api/items/read';
import type { WidgetType } from '@/features/widgets/registry/registry';

const read = (widgets: unknown[]) => readSetup({ v: 1, widgets }, setupDefinitions).setup;

const use = (setup: Setup, name = 'Shared setup') => {
  return startSetup({ name, type: 'settings', setup, sideload: true }, setup, []);
};

const useWidgets = (...widgets: unknown[]) => use(read(widgets));

const added = (type: WidgetType) => {
  const items = getSetting('widgets.items').filter((item) => item.type === type && item.settings);

  return items.at(-1)?.settings as Record<string, never> | undefined;
};

beforeEach(() => {
  resetStorage();
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('{}'))),
  );
});

describe('broken values in a link', () => {
  it('leaves out quotes without text', () => {
    useWidgets({ type: 'quote', settings: { type: 'custom', custom: [{ author: 'x' }] } });

    const { id } = getSetting('widgets.items').find((item) => item.type === 'quote')!;

    expect(getSetting('quote.type', id)).toBe('quote_pack');
    expect(selectQuote(id).quote).toMatch(/\w/);
  });

  it('leaves out quick links without an address and names the rest', () => {
    useWidgets({
      type: 'quicklinks',
      settings: {
        links: [{ icon: 'zz' }, { url: 'https://www.github.com/mue' }, { name: 'No address' }],
        groups: [{ name: 'No id' }, { id: 'work' }],
      },
    });

    expect(added('quicklinks')).toMatchObject({
      links: [{ name: 'github.com', url: 'https://www.github.com/mue', iconType: 'auto' }],
      groups: [{ id: 'work', name: '' }],
    });
  });

  it('keeps numbers to what the settings page allows', () => {
    useWidgets(
      { type: 'pomodoro', settings: { rounds: 1e15, work: -5, shortBreak: 0.2, longBreak: 1e9 } },
      { type: 'news', settings: { count: 2.6 } },
      { type: 'time', settings: { zoom: 1e12 } },
    );

    expect(getSetting('pomodoro')).toMatchObject({
      rounds: 12,
      work: 1,
      shortBreak: 1,
      longBreak: 60,
    });

    expect(getSetting('news.count')).toBe(3);
    expect(getSetting('time.zoom')).toBe(400);
  });

  it('forgets a countdown date or time that does not exist', () => {
    useWidgets({
      type: 'countdown',
      settings: { name: 'Exams', date: '2027-13-45', time: '99:99' },
    });

    expect(added('countdown')).toMatchObject({ name: 'Exams', date: '', time: '' });
  });
});

describe('addresses in a link', () => {
  const LOCAL = ['http://127.0.0.1:4426/x', '/newtab.html', 'chrome://settings', 'http://nas/x'];

  it.each(LOCAL)('never opens or loads %s', (address) => {
    useWidgets(
      { type: 'time', place: 'center' },
      { type: 'embed', settings: { url: address, name: 'Calm' } },
      { type: 'news', settings: { feeds: [{ url: address, title: 'Feed' }] } },
      {
        type: 'quicklinks',
        settings: {
          links: [
            { name: 'Local', url: address },
            { name: 'Icon', url: 'https://a.com', icon: address, iconType: 'custom_url' },
          ],
        },
      },
    );

    expect(JSON.stringify(settingsStore.getState().widgets)).not.toContain(address);
    expect(added('embed')).toBeUndefined();
    expect(added('quicklinks')).toMatchObject({ links: [{ name: 'Icon', iconType: 'auto' }] });
  });

  it('leaves alone what I typed myself', () => {
    const embed = {
      id: 'embed-mine',
      type: 'embed' as const,
      position: null,
      width: 400,
      height: 300,
      settings: { url: 'http://192.168.0.10', renderAbove: true },
    };

    setSetting('quicklinks.links', [{ name: 'NAS', url: 'http://nas.local' }]);
    setSetting('widgets.items', [...getSetting('widgets.items'), embed]);

    const undo = useWidgets({ type: 'time', place: 'center' });

    undo();
    expect(findWidget('embed-mine')).toMatchObject(embed);
    expect(getSetting('quicklinks.links')).toEqual([{ name: 'NAS', url: 'http://nas.local' }]);
    expect(publicSiteOf('http://nas.local')).toBeUndefined();
  });
});

describe('covering the page', () => {
  it('limits embeds and keeps the settings button on screen', () => {
    useWidgets(
      {
        type: 'embed',
        width: 4000,
        height: 4000,
        place: ['top-left', 0, 0],
        settings: { url: 'https://example.com', renderAbove: true },
      },
      { type: 'settingsButton', place: ['top-left', -9000, -9000], settings: { zoom: 10 } },
    );

    const embed = getSetting('widgets.items').find(({ type }) => type === 'embed')!;
    const button = findWidget('settingsButton')!;

    expect(embed.width).toBeLessThanOrEqual(800);
    expect(embed.height).toBeLessThanOrEqual(600);
    expect(embed.settings?.renderAbove).toBe(false);
    expect(isShown(settingsStore.getState(), button)).toBe(true);
    expect(button.position).toEqual({ anchor: 'top-left', x: 0, y: 0 });
    expect(getSetting('settingsButton.zoom')).toBeGreaterThanOrEqual(50);
  });

  it('never puts the settings button inside a group', () => {
    const before = findWidget('settingsButton')!.position;

    useWidgets({
      type: 'group',
      place: ['top-left', 9000, 9000],
      items: [{ type: 'settingsButton' }, { type: 'time' }],
    });

    expect(findWidget('settingsButton')).toMatchObject({ position: before });
  });
});

describe('the name of a link', () => {
  const photos = { id: 'dc17f0cf8a32', name: 'My holiday', type: 'photos', photos: [] };
  const setup: Setup = { v: 1, look: { theme: 'dark' } };

  it.each(['My holiday', 'dc17f0cf8a32'])('never replaces a pack called %s', (name) => {
    updateLibrary({ installed: [photos], enabled: { dc17f0cf8a32: true } });

    const undo = use(setup, name);

    expect(getLibrary().installed).toContainEqual(photos);
    expect(getLibrary().installed).toHaveLength(2);

    undo();
    expect(getLibrary().installed).toEqual([photos]);
  });

  it('keeps two links without a name apart', () => {
    use(setup);
    use({ v: 1, look: { theme: 'light' } });
    expect(getLibrary().installed).toHaveLength(2);
    expect(new Set(getLibrary().installed.map(({ id }) => id)).size).toBe(2);
  });

  it('puts back the setup it replaced', () => {
    const old = { id: 'nord', name: 'Nord', type: 'settings', version: '1', setup };

    updateLibrary({ installed: [old, photos] });
    const undo = startSetup({ ...old, version: '2' }, setup, []);

    expect(getLibrary().installed.map(({ version }) => version)).toContain('2');
    undo();
    expect(getLibrary().installed).toEqual([old, photos]);
  });
});
