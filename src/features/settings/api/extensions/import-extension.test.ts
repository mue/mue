import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';

import { getSetting, setSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import {
  clearAllBackgrounds,
  getBackgroundCount,
} from '@/features/background/api/custom-background-db';
import { importSettings } from '@/features/settings/api/import';
import { isShown } from '@/features/widgets/api/items';

const toasts = vi.hoisted(() => [] as { message: string; undo: () => void }[]);

vi.mock('@/lib/undo-toast', () => ({
  undoToast: (message: string, undo: () => void) => toasts.push({ message, undo }),
}));

const load = (file: object) => importSettings(JSON.stringify(file));

const shown = () => {
  const state = settingsStore.getState();

  return state.widgets.items.filter((item) => isShown(state, item));
};

const find = (type: string) => shown().filter((item) => item.type === type);

const tabliss = {
  version: 3,
  background: { id: 'bg', key: 'background/gradient', display: { blur: 4, luminosity: -0.2 } },
  'data/bg': { from: '#112233', to: '#445566', angle: 90, type: 'linear-gradient' },
  'widget/a': {
    id: 'a',
    key: 'widget/time',
    order: 1,
    display: { position: 'middleCentre', fontSize: 48, colour: '#ff0000' },
  },
  'data/a': { mode: 'analogue', showDate: true, timeZone: 'Europe/Paris' },
  'widget/b': { id: 'b', key: 'widget/links', order: 0, display: { position: 'topLeft' } },
  'data/b': {
    columns: 3,
    linkOpenStyle: true,
    links: [
      { name: 'Mue', url: 'https://muetab.com' },
      { name: 'Bad', url: 'javascript:alert(1)' },
    ],
  },
  'widget/c': { id: 'c', key: 'widget/todo', order: 2, display: { position: 'topLeft' } },
  'data/c': { items: [{ id: '1', contents: 'Tea', completed: true }] },
  'widget/d': { id: 'd', key: 'widget/nba', order: 3, display: { position: 'topRight' } },
  'widget/e': {
    id: 'e',
    key: 'widget/quote',
    order: 4,
    display: { position: 'free', xPercent: 95, yPercent: 95 },
  },
  'widget/f': null,
  locale: 'en',
  timeZone: null,
};

const bonjourr = {
  about: { browser: 'firefox', version: '22.4.0' },
  lang: 'en',
  dark: 'enable',
  greeting: 'Ada',
  greetingsmode: 'custom',
  greetingscustom: { morning: 'Hiya, $name' },
  time: true,
  main: true,
  quicklinks: true,
  hide: { date: true },
  linkstyle: 'text',
  linkgroups: { on: true, selected: 'Dev', groups: ['Dev', 'Social'] },
  clock: { ampm: true, timezone: '+2', worldclocks: true },
  worldclocks: [{ region: 'Paris', timezone: 'Europe/Paris' }],
  weather: { city: 'Leeds', unit: 'imperial' },
  notes: { on: true, text: 'Buy milk' },
  quotes: { on: true, author: true, type: 'user', userlist: 'Ada,Be kind, always' },
  backgrounds: { type: 'urls', urls: 'https://example.com/a.jpg\nnope', blur: 5, bright: 0.6 },
  move: {
    selection: 'triple',
    layouts: {
      triple: {
        grid: [
          ['notes', 'main', '.'],
          ['.', 'time', 'quicklinks'],
        ],
      },
    },
  },
  linksaaa: { _id: 'linksaaa', order: 1, parent: 'Social', title: 'B', url: 'https://b.com' },
  linksbbb: { _id: 'linksbbb', order: 0, parent: 'Dev', title: 'Tools', folder: true },
  linksccc: { _id: 'linksccc', order: 0, parent: 'linksbbb', title: '', url: 'https://a.com' },
};

const vec = (x: number, y: number) => ({ __type__: 'vec2', x, y });

const renewed = {
  locale: 'en',
  name: 'Ada',
  timeFormat: '12',
  background: { mode: 'Image', values: { images: [{ key: 'one' }], brightnessDark: 80 } },
  'large-one': { data: 'data:image/png;base64,AAAA' },
  widgets: [
    { id: 1, type: 'Clock', position: vec(0, 0), size: vec(15, 2), props: { showSeconds: true } },
    { id: 2, type: 'Links', position: vec(0, 6), size: vec(5, 5) },
    { id: 3, type: 'Greeting', position: vec(0, 2), size: vec(15, 1), props: {} },
    { id: 4, type: 'TodoList', position: vec(10, 6), size: vec(5, 5) },
    { id: 5, type: 'SpaceFlights', position: vec(5, 6), size: vec(5, 5), props: {} },
  ],
  'widget-state-2': {
    links: [
      { title: 'Heading', url: '' },
      { title: 'A', url: 'https://a.com' },
    ],
  },
  'widget-state-4': { list: [{ id: 'x', text: 'Tea', completed: false }] },
};

beforeEach(async () => {
  toasts.length = 0;
  resetStorage();
  await clearAllBackgrounds();
});

it('brings a Tabliss page', () => {
  load(tabliss);

  expect(getSetting('time')).toMatchObject({
    type: 'analogue',
    timezone: 'Europe/Paris',
    zoom: 200,
    colour: '#ff0000',
  });
  expect(getSetting('date.enabled')).toBe(true);
  expect(getSetting('quicklinks')).toMatchObject({ newTab: true, gridColumns: '3' });
  expect(getSetting('quicklinks.links').map(({ url }) => url)).toEqual(['https://muetab.com']);
  expect(getSetting('todo.items')).toEqual([{ id: '1', value: 'Tea', done: true }]);
  expect(getSetting('background')).toMatchObject({
    type: 'colour',
    colour: 'linear-gradient(90deg, #112233 0%, #445566 100%)',
    blur: 4,
    brightness: 80,
  });
  expect(toasts[0]?.message).toContain('1 widget ');
});

it('keeps widgets that share a corner together', () => {
  load(tabliss);

  const [first, second] = find('group');

  expect(first?.position?.anchor).toBe('top-left');
  expect(second?.position?.anchor).toBe('bottom-right');
  expect(find('quicklinks')[0]?.column).toBe(first?.id);
  expect(find('todo')[0]?.column).toBe(first?.id);
  expect(find('quoteInfo')[0]?.column).toBe(second?.id);
});

it('brings a Bonjourr page', async () => {
  load(bonjourr);

  const [clock, world] = find('time');

  expect(getSetting('app.theme')).toBe('dark');
  expect(getSetting('time')).toMatchObject({ format: 'twelvehour', timezone: 'auto' });
  expect(world?.settings).toMatchObject({ type: 'world', cities: [{ zone: 'Europe/Paris' }] });
  expect(find('date')).toHaveLength(0);
  expect(getSetting('greeting.name')).toBe('Ada');
  expect(getSetting('greeting.messages.morning')).toBe('Hiya');
  expect(getSetting('weather')).toMatchObject({
    location: { name: 'Leeds' },
    tempFormat: 'fahrenheit',
  });
  expect(getSetting('quote.custom')).toEqual([{ author: 'Ada', quote: 'Be kind, always' }]);
  expect(getSetting('notes.text')).toBe('Buy milk');
  expect(getSetting('quicklinks.links')).toMatchObject([
    { name: 'a.com', groupId: 'Dev' },
    { name: 'B', groupId: 'Social' },
  ]);
  expect(find('notes')[0]?.column).toBe('left');
  expect(find('quicklinks')[0]?.column).toBe('right');
  expect(clock?.column).toBe('center');
  expect(getSetting('background')).toMatchObject({ type: 'custom', blur: 5, brightness: 60 });
  await vi.waitFor(async () => expect(await getBackgroundCount()).toBe(1));
});

it('brings a Renewed Tab page', async () => {
  load(renewed);

  expect(getSetting('time')).toMatchObject({ format: 'twelvehour', seconds: true });
  expect(getSetting('greeting.name')).toBe('Ada');
  expect(getSetting('quicklinks.links')).toMatchObject([{ name: 'A', url: 'https://a.com' }]);
  expect(getSetting('todo.items')).toEqual([{ id: 'x', value: 'Tea', done: false }]);
  expect(find('quicklinks')[0]?.column).toBe('left');
  expect(find('todo')[0]?.column).toBe('right');
  expect(getSetting('background')).toMatchObject({ type: 'custom', brightness: 80 });
  await vi.waitFor(async () => expect(await getBackgroundCount()).toBe(1));
});

it('never changes what someone wrote, and undo puts the page back', () => {
  setSetting('todo.items', [{ id: 'mine', value: 'Mine', done: false }]);
  setSetting('todo.enabled', true);

  const before = settingsStore.getState();

  load(tabliss);

  const [copy] = find('todo');

  expect(getSetting('todo.items')).toMatchObject([{ value: 'Mine' }]);
  expect(getSetting('todo.enabled')).toBe(false);
  expect(copy?.id).not.toBe('todo');
  expect(copy?.settings).toMatchObject({ items: [{ value: 'Tea' }] });
  expect(find('settingsButton')).toHaveLength(1);

  toasts[0]?.undo();
  expect(settingsStore.getState()).toEqual(before);
});

it('leaves files made by Mue to the normal import', () => {
  load({ settings: { greeting: { name: 'Ada' } } });

  expect(toasts.map(({ message }) => message)).toEqual(['Settings imported']);
  expect(getSetting('greeting.name')).toBe('Ada');
});
