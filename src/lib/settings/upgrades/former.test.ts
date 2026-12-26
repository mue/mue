import { readSetup } from '@mue/widget-kit/setup';
import { beforeEach, describe, expect, it } from 'vitest';

import { read, schema } from '@/lib/settings';
import {
  currentSettings,
  updateFormer,
  withCurrentPaths,
  withCurrentSettings,
} from '@/lib/settings/upgrades/former';
import { legacySettings } from '@/lib/settings/upgrades/legacy/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { cleanSetup, completeSettings } from '@/features/setups/api/read/clean';

beforeEach(() => resetStorage());

const NO_DETAILS = Object.fromEntries(
  Object.keys(schema.weather.details).map((key) => [key, false]),
);

const analogue = { hourHand: false, secondHand: true, hourMarks: true, minuteMarks: false };

describe('settings under their former names', () => {
  it('leaves current settings as they are', () => {
    for (const type of ['time', 'date', 'weather', 'quicklinks'] as const) {
      expect(currentSettings(type, schema[type])).toBe(schema[type]);
    }

    expect(updateFormer({ 'settings:date': schema.date, 'settings:app': schema.app })).toEqual({});
  });

  it('keeps the tab icon someone chose before there were ready-made ones', () => {
    expect(currentSettings('app', { tabIcon: '🦊' })).toEqual({
      tabIcon: '🦊',
      tabIconStyle: 'custom',
    });

    for (const settings of [{ tabIcon: '' }, { tabIcon: '🦊', tabIconStyle: 'winter' }]) {
      expect(currentSettings('app', settings)).toBe(settings);
    }
  });

  it('keeps the date format that was in use', () => {
    const formats = { shortFormat: 'YMD', longFormat: 'MDY' };

    expect(currentSettings('date', { type: 'short', ...formats })).toEqual({
      type: 'short',
      format: 'YMD',
    });

    expect(currentSettings('date', { type: 'long', ...formats })).toEqual({
      type: 'long',
      format: 'MDY',
    });
  });

  it('shows the same weather as before', () => {
    const extraInfo = { humidity: true, showLocation: true, windDirection: true };

    expect(currentSettings('weather', { type: 'custom', extraInfo })).toEqual({
      type: 'expanded',
      details: { ...NO_DETAILS, humidity: true },
    });

    expect(currentSettings('weather', { type: 'custom' }).details).toEqual(NO_DETAILS);
    expect(currentSettings('weather', { type: 'expanded', extraInfo })).toEqual({
      type: 'expanded',
    });
  });

  it('turns the marks of the clock into one choice', () => {
    expect(currentSettings('time', { analogue })).toEqual({ secondHand: true, marks: 'hours' });
    expect(currentSettings('time', { analogue: { minuteMarks: true } })).toEqual({ marks: 'all' });
    expect(currentSettings('time', { analogue: { round: true } })).toEqual({ round: true });
  });

  it('keeps the choices for quick links', () => {
    const old = {
      pinned: true,
      grouping: { enabled: true, showHeaders: true, collapsible: true },
      bookmarkSync: { enabled: true, folderId: null, direction: 'import_only', lastSync: 1 },
    };

    expect(currentSettings('quicklinks', old)).toEqual({
      keepOpen: true,
      grouped: true,
      syncBookmarks: true,
    });
  });
});

describe('photos by time of day', () => {
  it('keeps the choice and its folders under the new name', () => {
    const dayFolders = { morning: 'Sunrise', afternoon: '', evening: '', night: 'Stars' };
    const stored = { 'settings:background': { type: 'custom', dayPhotos: true, dayFolders } };

    expect(updateFormer(stored)).toEqual({
      'settings:background': { type: 'custom', match: 'time', dayFolders },
    });

    expect(currentSettings('background', { dayPhotos: false })).toEqual({ match: 'none' });
    expect(currentSettings('background', schema.background)).toBe(schema.background);
  });

  it('never lets an older device undo a newer choice', () => {
    const former = { 'sync:background.dayPhotos': true };

    expect(withCurrentPaths(former, 'sync:')).toEqual({ 'sync:background.match': 'time' });

    expect(withCurrentPaths({ ...former, 'sync:background.match': 'theme' }, 'sync:')).toEqual({
      'sync:background.match': 'theme',
    });
  });
});

describe('where former settings come from', () => {
  const copy = { id: 'time-abc', type: 'time', settings: { type: 'analogue', analogue } };
  const main = { id: 'date', type: 'date', settings: null };

  it('updates stored settings, copies and the backup of a setup, once', () => {
    const values = {
      'settings:date': { type: 'long', longFormat: 'YMD', shortFormat: 'DMY' },
      'settings:widgets': { push: false, items: [copy, main] },
      'library:presetBackup': {
        setup: 'x',
        before: {
          look: {},
          items: [
            { id: 'time-abc', settings: { analogue } },
            { id: 'date', settings: null },
          ],
          sections: { quicklinks: { pinned: true } },
        },
        added: { 'weather-1': { type: 'custom' } },
      },
    };

    const updated = updateFormer(values);

    expect(updated['settings:date']).toEqual({ type: 'long', format: 'YMD' });
    expect(updated['settings:widgets']).toEqual({
      push: false,
      items: [{ ...copy, settings: { type: 'analogue', secondHand: true, marks: 'hours' } }, main],
    });

    expect(updated['library:presetBackup']).toMatchObject({
      before: {
        items: [
          { id: 'time-abc', settings: { secondHand: true, marks: 'hours' } },
          { id: 'date', settings: null },
        ],
        sections: { quicklinks: { keepOpen: true } },
      },
      added: { 'weather-1': { type: 'expanded', details: NO_DETAILS } },
    });

    expect(updateFormer({ ...values, ...updated })).toEqual({});
  });

  it('updates exports', () => {
    const settings = { date: { type: 'short', shortFormat: 'MDY' }, widgets: { items: [copy] } };
    const updated = withCurrentSettings(settings);

    expect(read(updated, 'date.format')).toBe('MDY');
    expect(read(updated, 'widgets.items.0.settings.marks')).toBe('hours');
  });

  it('updates synced settings, and prefers a current value over a former one', () => {
    const former = {
      'sync:date.type': 'long',
      'sync:date.longFormat': 'MDY',
      'sync:app.theme': 'x',
    };

    expect(withCurrentPaths(former, 'sync:')).toEqual({
      'sync:date.type': 'long',
      'sync:date.format': 'MDY',
      'sync:app.theme': 'x',
    });

    expect(withCurrentPaths({ ...former, 'sync:date.format': 'YMD' }, 'sync:')).toMatchObject({
      'sync:date.format': 'YMD',
    });
  });

  it('updates 7.x settings', () => {
    const settings = legacySettings({
      dateType: 'short',
      dateFormat: 'MDY',
      longFormat: 'YMD',
      weatherType: '4',
      humidity: 'true',
      windDirection: 'true',
      minuteMarks: 'true',
      secondHand: 'true',
      hourHand: 'false',
      quicklinks_config: '{"groupingEnabled":true,"bookmarkSyncEnabled":true}',
    });

    expect(settings.date).toEqual({ type: 'short', format: 'MDY' });
    expect(settings.weather).toEqual({
      type: 'expanded',
      details: { ...NO_DETAILS, humidity: true },
    });
    expect(settings.time).toEqual({ secondHand: true, marks: 'all' });
    expect(settings.quicklinks).toEqual({ grouped: true, syncBookmarks: true });
  });

  it('updates links that were shared before, also inside a group', () => {
    const link = {
      v: 1,
      widgets: [
        { type: 'weather', settings: { type: 'custom', extraInfo: { humidity: true } } },
        { type: 'group', items: [{ type: 'date', settings: { longFormat: 'YMD' } }] },
        { type: 'time', settings: { type: 'analogue', analogue } },
        { type: 'quicklinks', settings: { pinned: true, grouping: { enabled: true } } },
      ],
    };

    const { setup, dropped } = readSetup(link, setupDefinitions);
    const [weather, group, time, quicklinks] = cleanSetup(setup).value.widgets!;

    expect(dropped).toEqual([]);
    expect(completeSettings(weather!)).toMatchObject({
      type: 'expanded',
      details: { ...NO_DETAILS, humidity: true },
    });
    expect(completeSettings(group!.items![0]!)).toMatchObject({ type: 'long', format: 'YMD' });
    expect(completeSettings(time!)).toMatchObject({ secondHand: true, marks: 'hours' });
    expect(completeSettings(quicklinks!)).toMatchObject({ keepOpen: true, grouped: true });
  });
});
