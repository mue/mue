import { beforeEach, describe, expect, it } from 'vitest';

import { getSetting, schema, setSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { addWidget } from '@/features/widgets/api/items/add';
import { moveToColumn, placeAll, updateWidget } from '@/features/widgets/api/items/change';
import { duplicateWidget } from '@/features/widgets/api/items/duplicate';
import { columnOf, findWidget, inColumn, isShown } from '@/features/widgets/api/items/read';
import { applyLayout, LAYOUT_NAMES, LAYOUTS, resetLayout } from '@/features/widgets/api/layouts';

beforeEach(() => resetStorage());

const shownIds = () => {
  const state = settingsStore.getState();

  return getSetting('widgets.items')
    .filter((item) => isShown(state, item))
    .map(({ id }) => id);
};

const customise = () => {
  const group = addWidget('group');
  const clock = addWidget('time');
  const embed = addWidget('embed');

  moveToColumn(clock, 0, group);
  moveToColumn('quote', 0, 'left');
  updateWidget('greeting', { width: 500 });
  updateWidget(embed, { position: { anchor: 'top', x: 0, y: 50 }, width: 640 });
  placeAll({ photo: { anchor: 'bottom', x: 0, y: 0 } });
  setSetting('time.zoom', 200);
  setSetting('time.zoom', 200, clock);
  setSetting('quote.enabled', false);

  return { group, clock, embed };
};

describe('resetting the layout', () => {
  it('puts everything back without removing widgets or changing which are shown', () => {
    const { group, clock, embed } = customise();
    const shown = shownIds().toSorted();

    resetLayout();

    expect(getSetting('widgets.items').slice(0, schema.widgets.items.length)).toEqual(
      schema.widgets.items,
    );
    expect(getSetting('widgets.controls')).toEqual(schema.widgets.controls);
    expect(getSetting('time.zoom')).toBe(100);
    expect(getSetting('time.zoom', clock)).toBe(100);
    expect(shownIds().toSorted()).toEqual(shown);
    expect(inColumn(getSetting('widgets.items'), group).map(({ id }) => id)).toEqual([clock]);
    expect(findWidget(embed)).toMatchObject({ position: null, column: 'center', width: 640 });
  });

  it('can be undone', () => {
    customise();
    const before = settingsStore.getState();

    resetLayout()();

    expect(settingsStore.getState()).toEqual(before);
  });
});

describe('ready-made layouts', () => {
  it('keeps what was written or added since when undone', () => {
    const notes = duplicateWidget('notes')!;
    const undo = applyLayout('clock');

    setSetting('notes.text', 'Written since', notes);

    const later = addWidget('embed');

    undo();
    expect(getSetting('notes.text', notes)).toBe('Written since');
    expect(findWidget(later)).toBeDefined();
  });

  it('default matches a new install', () => {
    const shown = shownIds();
    const placeOf = (id: string) => {
      const item = findWidget(id)!;

      return item.position ?? columnOf(item);
    };
    const places = shown.map(placeOf);

    applyLayout('clock');
    applyLayout('default');

    expect(shownIds()).toEqual(shown);
    expect(shown.map(placeOf)).toEqual(places);
  });

  it.each(LAYOUT_NAMES)('%s shows its own widgets and keeps added ones', (name) => {
    const { group, clock, embed } = customise();
    const before = settingsStore.getState();
    const undo = applyLayout(name);

    expect(shownIds().toSorted()).toEqual(
      [
        ...Object.keys(LAYOUTS[name]),
        ...(typeof LAYOUTS[name].quote === 'object' ? ['group-quote'] : []),
        'settingsButton',
        'refresh',
        'maximise',
        group,
        clock,
        embed,
      ].toSorted(),
    );

    undo();
    expect(settingsStore.getState()).toEqual(before);
  });
});

describe('buttons', () => {
  it('stay in a row at the top right in every layout', () => {
    const copy = addWidget('refresh');

    placeAll({
      refresh: { anchor: 'bottom', x: 0, y: 0 },
      [copy]: { anchor: 'left', x: 0, y: 0 },
    });

    setSetting('maximise.enabled', false);

    for (const name of LAYOUT_NAMES) {
      applyLayout(name);

      const placed = ['settingsButton', 'refresh', 'maximise', copy].map(
        (id) => findWidget(id)?.position,
      );

      expect(placed).toEqual([16, 67, 118, 170].map((x) => ({ anchor: 'top-right', x, y: 16 })));
      expect(getSetting('refresh.enabled')).toBe(true);
      expect(getSetting('maximise.enabled')).toBe(false);
    }
  });
});
