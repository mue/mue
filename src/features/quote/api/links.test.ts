import { beforeEach, describe, expect, it } from 'vitest';

import { getSetting, setSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { followedQuote, followersOf } from '@/features/quote/api/links';
import { addWidget } from '@/features/widgets/api/items/add';
import { updateWidget } from '@/features/widgets/api/items/change';
import { duplicateWidget } from '@/features/widgets/api/items/duplicate';
import { findWidget, isShown } from '@/features/widgets/api/items/read';
import { removeWidget } from '@/features/widgets/api/items/remove';
import { pairOf } from '@/features/widgets/api/pairs';
import { widgetUndo } from '@/features/widgets/editor/undo/undo';

const state = () => settingsStore.getState();
const items = () => getSetting('widgets.items');
const shown = () => items().filter((item) => isShown(state(), item));
const typed = (type: string) => shown().filter((item) => item.type === type);
const infoOf = (quote: string) => followersOf(state(), quote).map(({ id }) => id);

const pinned = { anchor: 'bottom', x: 0, y: 20 } as const;

function pinQuote() {
  updateWidget('quote', { position: pinned });
  removeWidget('quote');
  addWidget('quote');
}

beforeEach(() => resetStorage());

describe('the quote an author belongs to', () => {
  it('comes with a new quote and with a copy of one', () => {
    const added = addWidget('quote');
    const copied = duplicateWidget(added)!;

    expect(infoOf(added)).toHaveLength(1);
    expect(infoOf(copied)).toHaveLength(1);
    expect(infoOf('quote')).toEqual(['quoteInfo']);

    const order = items().map(({ id }) => id);

    expect(order.indexOf(infoOf(copied)[0]!)).toBe(order.indexOf(copied) + 1);
  });

  it('is not added to a copy of a quote without one', () => {
    removeWidget('quoteInfo');
    expect(infoOf(duplicateWidget('quote')!)).toEqual([]);
  });

  it('goes with its quote and comes back with it', () => {
    const added = addWidget('quote');
    const before = items();
    const undo = removeWidget(added);

    expect(typed('quoteInfo').map(({ id }) => id)).toEqual(['quoteInfo']);
    undo();
    expect(items()).toEqual(before);

    removeWidget('quote')();
    expect(getSetting('quote.enabled') && getSetting('quoteInfo.enabled')).toBe(true);
  });

  it('can be removed and added again on its own', () => {
    removeWidget('quoteInfo');
    expect(getSetting('quote.enabled')).toBe(true);
    expect(addWidget('quoteInfo')).toBe('quoteInfo');
    expect(getSetting('quoteInfo.enabled')).toBe(true);
  });

  it('is the quote without an author when one is added', () => {
    const added = addWidget('quote');

    removeWidget(infoOf(added)[0]!);

    const info = addWidget('quoteInfo');

    expect(followedQuote(state(), info)).toBe(added);
  });

  it('is the first quote left when its own is hidden, or none', () => {
    const added = addWidget('quote');

    setSetting('quote.enabled', false);
    expect(followedQuote(state(), 'quoteInfo')).toBe(added);

    removeWidget(added);
    expect(followedQuote(state(), 'quoteInfo')).toBeNull();
    expect(shown().map(({ id }) => id)).toContain('quoteInfo');
  });

  it('links copies to each other when a group is copied', () => {
    const group = addWidget('group');

    settingsStore.setState(({ widgets }) => ({
      widgets: {
        ...widgets,
        items: widgets.items.map((item) => {
          return item.type.startsWith('quote') ? { ...item, column: group } : item;
        }),
      },
    }));

    const copy = duplicateWidget(group)!;
    const members = items().filter(({ column }) => column === copy);
    const [quote, info] = members;

    expect(members).toHaveLength(2);
    expect(followedQuote(state(), info!.id)).toBe(quote!.id);
  });
});

describe('a pinned quote and its author', () => {
  it('go back where they were together', () => {
    pinQuote();

    const pair = pairOf(items(), 'quote');

    expect(pair?.position).toEqual(pinned);
    expect(pairOf(items(), 'quoteInfo')).toBe(pair);

    removeWidget('quote');
    expect(findWidget('quote')?.position).toEqual(pinned);
    expect(typed('group')).toEqual([]);

    addWidget('quote');
    expect(pairOf(items(), 'quote')?.position).toEqual(pinned);
  });

  it('leaves the quote in place when the author is removed', () => {
    pinQuote();

    const before = items();
    const undo = removeWidget('quoteInfo');

    expect(findWidget('quote')?.position).toEqual(pinned);
    undo();
    expect(items()).toEqual(before);
  });

  it('are copied together', () => {
    pinQuote();

    const copy = duplicateWidget('quote')!;

    expect(pairOf(items(), copy)?.position).toEqual({ anchor: 'bottom', x: 24, y: 44 });
    expect(infoOf(copy)).toHaveLength(1);
  });
});

it('is one step to undo', () => {
  const stop = widgetUndo.watch();
  const before = items();

  const added = widgetUndo.run(() => addWidget('quote'));

  widgetUndo.run(() => removeWidget(added));
  expect(widgetUndo.steps.getState().past).toHaveLength(2);
  widgetUndo.undo();
  expect(typed('quoteInfo')).toHaveLength(2);
  widgetUndo.undo();
  expect(items()).toEqual(before);
  stop();
});
