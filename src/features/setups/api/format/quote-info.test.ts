import { decodeSetup, encodeSetup } from '@mue/widget-kit/link';
import { createSetup, readSetup, type Setup } from '@mue/widget-kit/setup';
import { beforeEach, describe, expect, it } from 'vitest';

import { getSetting, setSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { followedQuote, followersOf } from '@/features/quote/api/links';
import { addWidgets } from '@/features/setups/api/apply/add-widgets';
import { startSetup } from '@/features/setups/api/apply/start-setup';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { leaveSetup } from '@/features/setups/api/go-back/go-back';
import { cleanSetup } from '@/features/setups/api/read/clean';
import { setupFromPreset } from '@/features/setups/api/read/preset';
import { setupState } from '@/features/setups/api/share/setup-state';
import { addWidget } from '@/features/widgets/api/items/add';
import { findWidget, isShown } from '@/features/widgets/api/items/read';
import { removeWidget } from '@/features/widgets/api/items/remove';

const state = () => settingsStore.getState();
const shown = () => state().widgets.items.filter((item) => isShown(state(), item));
const quotes = () => shown().filter(({ type }) => type === 'quote');
const read = (setup: object) => readSetup({ v: 1, ...setup }, setupDefinitions).setup;
const widgetsOf = (setup: object) => cleanSetup(read(setup)).value.widgets;

const start = (setup: Setup) => {
  return startSetup({ id: 'a', name: 'a', type: 'settings', setup }, setup, []);
};

const share = () => {
  const setup = createSetup(setupState(state()), setupDefinitions);

  return decodeSetup(encodeSetup(setup), setupDefinitions).setup;
};

beforeEach(() => resetStorage());

describe('setups made before the author was a widget', () => {
  it('show the author under a stacked quote', () => {
    expect(
      widgetsOf({
        widgets: [{ type: 'quote', place: 'left', settings: { authorImage: false } }],
      }),
    ).toEqual([
      { type: 'quote', place: 'left', settings: {} },
      { type: 'quoteInfo', place: 'left', settings: { image: false } },
    ]);
  });

  it('keep both where a quote is pinned', () => {
    start(read({ widgets: [{ type: 'quote', place: ['bottom', 0, 16], width: 500 }] }));

    const quote = findWidget('quote')!;

    expect(findWidget(quote.column)?.position).toEqual({ anchor: 'bottom', x: 0, y: 16 });
    expect(quote.width).toBe(500);
    expect(findWidget('quoteInfo')?.column).toBe(quote.column);
  });

  it('leave it out when it was off', () => {
    start(read({ widgets: [{ type: 'quote', settings: { authorDetails: false } }] }));

    expect(getSetting('quoteInfo.enabled')).toBe(false);
    expect(quotes()).toHaveLength(1);
  });

  it('size it like the quote in the legacy style', () => {
    const look = { widgetStyle: 'legacy' };

    expect(
      widgetsOf({ look, widgets: [{ type: 'quote', settings: { zoom: 150 } }] })?.[1],
    ).toMatchObject({ settings: { zoom: 150 } });
  });

  it('add it with a shared quote', () => {
    const { undo } = addWidgets(read({ widgets: [{ type: 'quote' }] }).widgets!);
    const added = quotes().at(-1)!;

    expect(added.id).not.toBe('quote');
    expect(followersOf(state(), added.id)).toHaveLength(1);
    undo();
    expect(quotes()).toHaveLength(1);
  });

  it('follow the switches and order of a preset', () => {
    const preset = (settings: Record<string, string>) => {
      const pack = { name: 'Old', type: 'settings', settings };

      return cleanSetup(setupFromPreset(pack, state())).value.widgets!.map(({ type }) => type);
    };

    const on = preset({ order: '["quote","time"]', quote: 'true' });

    expect(on.indexOf('quoteInfo')).toBe(on.indexOf('quote') + 1);
    expect(preset({ authorDetails: 'false' })).not.toContain('quoteInfo');
    expect(preset({ quote: 'false' })).not.toContain('quoteInfo');
  });
});

describe('new setups', () => {
  it('say when a quote has no author, so older versions leave it out too', () => {
    removeWidget('quoteInfo');

    const setup = share();

    expect(setup.widgets?.find(({ type }) => type === 'quote')?.settings).toEqual({
      authorDetails: false,
    });

    addWidget('quoteInfo');
    start(setup);
    expect(getSetting('quoteInfo.enabled')).toBe(false);
  });

  it('keep which quote each author belongs to', () => {
    const second = addWidget('quote');

    setSetting('quoteInfo.quote', second);
    setSetting('quoteInfo.quote', 'quote', followersOf(state(), second)[1]!.id);

    const setup = share();

    resetStorage();
    start(setup);

    const [first, other] = quotes().map(({ id }) => id);
    const infos = shown().filter(({ type }) => type === 'quoteInfo');

    expect(infos.map(({ id }) => followedQuote(state(), id))).toEqual([other, first]);
  });

  it('put the author back with its own quote afterwards', () => {
    const second = addWidget('quote');
    const before = state().widgets.items;

    start(read({ widgets: [{ type: 'time' }, { type: 'quote' }] }));
    leaveSetup();

    expect(state().widgets.items.map(({ id }) => id)).toEqual(before.map(({ id }) => id));
    expect(followersOf(state(), second)).toHaveLength(1);
    expect(followedQuote(state(), 'quoteInfo')).toBe('quote');
  });
});
