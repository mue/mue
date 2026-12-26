import { beforeEach, describe, expect, it } from 'vitest';

import { schema, settingsStore } from '@/lib/settings';
import { fromLegacy } from '@/lib/settings/upgrades/legacy/convert';
import {
  separateQuoteInfo,
  withQuoteInfo,
  withSyncedInfo,
} from '@/lib/settings/upgrades/quote-info';
import type { StoredValues } from '@/lib/storage/backend';
import { resetStorage } from '@/lib/storage/persisted';

import { ANCHOR_NAMES } from '@/features/widgets/api/geometry/anchors';
import type { WidgetItem } from '@/features/widgets/settings';

const older = schema.widgets.items.filter(({ id }) => id !== 'quoteInfo');

const quoteAt = (changes: Partial<WidgetItem>) => {
  return older.map((item) => (item.id === 'quote' ? { ...item, ...changes } : item));
};

const copy = (settings: object, changes: Partial<WidgetItem> = {}): WidgetItem => ({
  id: 'quote-abc',
  type: 'quote',
  position: null,
  width: null,
  height: null,
  settings: { ...schema.quote, authorDetails: true, ...settings },
  ...changes,
});

const itemsOf = (values: StoredValues) => {
  return (values['settings:widgets'] as { items: WidgetItem[] }).items;
};

const find = (values: StoredValues, id: string) => itemsOf(values).find((item) => item.id === id);
const infoOf = (values: StoredValues) => values['settings:quoteInfo'];
const order = (values: StoredValues) => itemsOf(values).map(({ id }) => id);

beforeEach(() => resetStorage());

describe('giving the author of a quote its own widget', () => {
  it('leaves a new install as it is', () => {
    const values = separateQuoteInfo({ 'settings:app': {}, 'settings:widgets': { items: older } });

    expect(itemsOf(values)).toEqual(schema.widgets.items);
    expect(infoOf(values)).toEqual(schema.quoteInfo);
  });

  it('happens once', () => {
    const values = { 'settings:widgets': { items: older } };
    const separated = { ...values, ...separateQuoteInfo(values) };

    expect(separateQuoteInfo(separated)).toEqual({});
  });

  it('moves the switches and removes them from the quote', () => {
    const values = separateQuoteInfo({
      'settings:widgets': { items: older, push: false },
      'settings:quote': { enabled: true, zoom: 150, authorImage: false, authorLink: false },
    });

    expect(infoOf(values)).toMatchObject({ enabled: true, image: false, link: false, zoom: 100 });
    expect(values['settings:quote']).toEqual({ enabled: true, zoom: 150 });
    expect(values['settings:widgets']).toMatchObject({ push: false });
  });

  it('keeps the size, font and colour the author had in the legacy style', () => {
    const font = { family: 'Inter', weight: '700', style: '' };

    const values = separateQuoteInfo({
      'settings:app': { widgetStyle: 'legacy' },
      'settings:widgets': { items: older },
      'settings:quote': { zoom: 150, font, colour: '#ff0000' },
    });

    expect(infoOf(values)).toMatchObject({ zoom: 150, font, colour: '#ff0000' });
  });

  it.each([
    ['the author is off', { enabled: true, authorDetails: false }],
    ['the quote is off', { enabled: false, authorDetails: true }],
  ])('has nothing to show when %s', (_name, quote) => {
    const position = { anchor: 'top' as const, x: 0, y: 40 };

    const values = separateQuoteInfo({
      'settings:widgets': { items: quoteAt({ position }) },
      'settings:quote': quote,
    });

    expect(infoOf(values)).toMatchObject({ enabled: false });
    expect(find(values, 'quote')).toMatchObject({ position });
    expect(itemsOf(values).some(({ type }) => type === 'group')).toBe(false);
  });

  it.each(ANCHOR_NAMES)('keeps both together where a quote is pinned to %s', (anchor) => {
    const position = { anchor, x: 30, y: 40 };
    const values = separateQuoteInfo({
      'settings:widgets': { items: quoteAt({ position, width: 500 }) },
    });

    expect(find(values, 'group-quote')).toMatchObject({
      position,
      settings: { background: 'none', direction: 'column' },
    });

    expect(find(values, 'quote')).toMatchObject({
      position: null,
      column: 'group-quote',
      width: 500,
    });

    expect(find(values, 'quoteInfo')).toMatchObject({ position: null, column: 'group-quote' });
    expect(order(values).indexOf('quoteInfo')).toBe(order(values).indexOf('quote') + 1);
  });

  it.each(['left', 'right', 'group-1'])('stays under a quote in %s', (column) => {
    const values = separateQuoteInfo({ 'settings:widgets': { items: quoteAt({ column }) } });

    expect(find(values, 'quoteInfo')).toMatchObject({ column, position: null });
    expect(order(values).indexOf('quoteInfo')).toBe(order(values).indexOf('quote') + 1);
  });

  it('gives every copy its own, linked to it', () => {
    const position = { anchor: 'left' as const, x: 16, y: 0 };

    const values = separateQuoteInfo({
      'settings:widgets': {
        items: [
          ...older,
          copy({ authorImage: false }, { position }),
          copy({ authorDetails: false }, { id: 'quote-quiet' }),
          copy({}, { id: 'quote-gone', hidden: true }),
        ],
      },
    });

    expect(find(values, 'quoteInfo-quote-abc')).toMatchObject({
      column: 'group-quote-abc',
      settings: { quote: 'quote-abc', image: false, enabled: true },
    });

    expect(find(values, 'group-quote-abc')).toMatchObject({ position });
    expect(find(values, 'quoteInfo-quote-gone')).toMatchObject({ hidden: true });
    expect(find(values, 'quoteInfo-quote-quiet')).toBeUndefined();
    expect(find(values, 'quote-abc')?.settings).not.toHaveProperty('authorImage');
  });
});

describe('older sources', () => {
  it('puts it after the quote in the order of a 7.x install', () => {
    const values = fromLegacy({ order: '["quote","time"]', authorImg: 'false', quote: 'true' });

    expect(order(values).slice(0, 3)).toEqual(['quote', 'quoteInfo', 'time']);
    expect(infoOf(values)).toMatchObject({ enabled: true, image: false });
    expect(values['settings:quote']).not.toHaveProperty('authorImage');
  });

  it('keeps the author off from 7.x', () => {
    expect(infoOf(fromLegacy({ authorDetails: 'false' }))).toMatchObject({ enabled: false });
    expect(infoOf(fromLegacy({ quote: 'false' }))).toMatchObject({ enabled: false });
  });

  it('upgrades an 8.0 export once', () => {
    const old = { quote: { enabled: true, authorDetails: false }, widgets: { items: older } };
    const upgraded = withQuoteInfo(old);

    expect(upgraded).toMatchObject({ quoteInfo: { enabled: false } });
    expect(withQuoteInfo(upgraded)).toEqual(upgraded);
    expect(withQuoteInfo(settingsStore.getState())).toEqual(settingsStore.getState());
  });

  it('reads the switches a device before this change synced', () => {
    const items = { 'sync:quote.authorDetails': false, 'sync:quote.authorImage': false };

    expect(withSyncedInfo(items)).toMatchObject({
      'sync:quoteInfo.enabled': false,
      'sync:quoteInfo.image': false,
    });

    const newer = { ...items, 'sync:quoteInfo.enabled': true };

    expect(withSyncedInfo(newer)).toBe(newer);
  });

  it('upgrades the backup kept while a setup is in use', () => {
    const position = { anchor: 'bottom', x: 0, y: 16 };

    const values = separateQuoteInfo({
      'settings:widgets': { items: older },
      'library:presetBackup': {
        setup: 'study',
        shown: ['quote', 'time'],
        added: {},
        enabled: {},
        before: {
          look: { widgetStyle: 'new' },
          controls: {},
          items: older.map((item) => {
            return { ...item, type: undefined, ...(item.id === 'quote' && { position }) };
          }),
          sections: { quote: { enabled: true, authorDetails: true, authorLink: false } },
        },
      },
    });

    const backup = values['library:presetBackup'] as {
      shown: string[];
      before: { items: WidgetItem[]; sections: Record<string, object> };
    };

    expect(backup.shown).toContain('quoteInfo');
    expect(backup.before.sections.quoteInfo).toMatchObject({ enabled: true, link: false });
    expect(backup.before.items.find(({ id }) => id === 'group-quote')).toMatchObject({ position });
  });
});
