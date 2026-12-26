import { beforeEach, describe, expect, it } from 'vitest';

import { getSetting, setSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { addWidget } from '@/features/widgets/api/items/add';
import { moveToColumn, placeAll, updateWidget } from '@/features/widgets/api/items/change';
import { duplicateWidget } from '@/features/widgets/api/items/duplicate';
import { findWidget, inColumn, isShown } from '@/features/widgets/api/items/read';
import { removeWidget } from '@/features/widgets/api/items/remove';

beforeEach(() => resetStorage());

const column = () => {
  const state = settingsStore.getState();

  return getSetting('widgets.items')
    .filter((item) => item.position === null && isShown(state, item))
    .map((item) => item.id);
};

describe('adding widgets', () => {
  it('brings back the original before making copies', () => {
    expect(getSetting('date.enabled')).toBe(false);
    expect(addWidget('date')).toBe('date');
    expect(getSetting('date.enabled')).toBe(true);

    const copy = addWidget('date');

    expect(copy).not.toBe('date');
    expect(column()).toEqual(['greeting', 'time', 'quote', 'quoteInfo', 'date', copy]);
  });

  it('always makes a new embed', () => {
    expect(addWidget('embed')).not.toBe(addWidget('embed'));
  });
});

describe('copies', () => {
  it('have their own settings', () => {
    const copy = addWidget('time');

    setSetting('time.format', 'twelvehour', copy);
    setSetting('time.font.weight', '700', copy);

    expect(getSetting('time.format', copy)).toBe('twelvehour');
    expect(getSetting('time.font', copy)).toMatchObject({ weight: '700' });
    expect(getSetting('time.format')).toBe('twentyfourhour');
    expect(getSetting('time.format', 'time')).toBe('twentyfourhour');
    expect(getSetting('time.font.weight')).toBe('');
  });

  it('still read settings of other sections', () => {
    const copy = addWidget('time');

    setSetting('app.timezone', 'Europe/Paris', copy);
    expect(getSetting('app.timezone')).toBe('Europe/Paris');
    expect(getSetting('app.timezone', copy)).toBe('Europe/Paris');
  });

  it('fall back to the default for settings they do not have', () => {
    const copy = addWidget('time');

    setSetting(
      'widgets.items',
      getSetting('widgets.items').map((item) =>
        item.id === copy ? { ...item, settings: {} } : item,
      ),
    );

    expect(getSetting('time.zoom', copy)).toBe(100);
  });

  it('start from the widget they duplicate, next to it', () => {
    setSetting('time.zoom', 150);
    updateWidget('time', { position: { anchor: 'top', x: 0, y: 40 } });

    const copy = duplicateWidget('time')!;

    setSetting('time.zoom', 80);

    expect(getSetting('time.zoom', copy)).toBe(150);
    expect(findWidget(copy)?.position).toEqual({ anchor: 'top', x: 24, y: 64 });
  });
});

describe('removing widgets', () => {
  it('deletes a copy and can put it back', () => {
    const copy = addWidget('quote');

    setSetting('quote.zoom', 60, copy);
    const undo = removeWidget(copy);

    expect(findWidget(copy)).toBeUndefined();

    undo();
    expect(getSetting('quote.zoom', copy)).toBe(60);
  });

  it('keeps the settings of an original', () => {
    setSetting('greeting.name', 'Ada');
    removeWidget('greeting');

    expect(column()).not.toContain('greeting');

    addWidget('greeting');
    expect(getSetting('greeting.name')).toBe('Ada');
  });
});

describe('groups', () => {
  const members = (id: string) =>
    inColumn(getSetting('widgets.items'), id).map((item) => item.type);

  it('hold widgets, and let go of them when removed', () => {
    const group = addWidget('group');

    moveToColumn('time', 0, group);
    moveToColumn('quote', 0, group);
    expect(members(group)).toEqual(['quote', 'time']);

    const undo = removeWidget(group);

    expect(findWidget('time')?.column).toBe('center');

    undo();
    expect(members(group)).toEqual(['quote', 'time']);
  });

  it('are duplicated with what is in them', () => {
    const group = addWidget('group');

    setSetting('group.description', 'Clocks', group);
    moveToColumn('time', 0, group);

    const copy = duplicateWidget(group)!;

    expect(getSetting('group.description', copy)).toBe('Clocks');
    expect(members(copy)).toEqual(['time']);
    expect(members(group)).toEqual(['time']);
  });
});

describe('buttons', () => {
  it('line up beside each other when more are added', () => {
    const copy = addWidget('refresh');

    setSetting('refresh.target', 'quote', copy);

    expect(findWidget(copy)?.position).toEqual({ anchor: 'top-right', x: 169, y: 16 });
    expect(getSetting('refresh.target')).toBe('page');
    expect(getSetting('refresh.target', copy)).toBe('quote');
  });
});

describe('ordering', () => {
  it('places widgets and page controls together', () => {
    const position = { anchor: 'top', x: 0, y: 40 } as const;

    placeAll({ time: position, photo: position });

    expect(findWidget('time')?.position).toEqual(position);
    expect(getSetting('widgets.controls')).toEqual({ photo: position });
  });

  it('moves widgets within and into the column', () => {
    moveToColumn('quote', 0);
    expect(column()).toEqual(['quote', 'greeting', 'time', 'quoteInfo']);

    moveToColumn('search', 1);
    expect(column()).toEqual(['quote', 'search', 'greeting', 'time', 'quoteInfo']);

    moveToColumn('quote', 3);
    expect(column()).toEqual(['search', 'greeting', 'time', 'quote', 'quoteInfo']);
  });

  it('keeps a separate order for each column', () => {
    moveToColumn('quote', 0, 'left');
    moveToColumn('time', 0, 'left');

    const ids = (side: 'left' | 'center') => {
      const state = settingsStore.getState();
      const shown = getSetting('widgets.items').filter((item) => isShown(state, item));

      return inColumn(shown, side).map((item) => item.id);
    };

    expect(ids('left')).toEqual(['time', 'quote']);
    expect(ids('center')).toEqual(['greeting', 'quoteInfo']);
    expect(findWidget(duplicateWidget('time'))?.column).toBe('left');
  });
});
