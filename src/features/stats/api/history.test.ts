import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('indexedDB', new IDBFactory());
});

describe('event log', () => {
  it('stores events, filters them by time and clears them', async () => {
    const { clearEventLog, getEvents, logEvent } = await import('@/features/stats/api/history');

    await logEvent({ type: 'tab-load', name: 'new-tab', timestamp: 1000 });
    await logEvent({ type: 'feature', name: 'search', timestamp: 5000 });
    await logEvent({ type: 'feature', name: 'search', timestamp: 9000 });

    expect((await getEvents()).map((event) => event.timestamp)).toEqual([1000, 5000, 9000]);
    expect((await getEvents(2000, 9000)).map((event) => event.timestamp)).toEqual([5000, 9000]);

    await clearEventLog();
    expect(await getEvents()).toEqual([]);
  });

  it('adds events from a backup once, and can take them out again', async () => {
    const { addEvents, getEvents, logEvent, removeEvents } =
      await import('@/features/stats/api/history');

    const tab = { type: 'tab-load', name: 'new-tab', timestamp: 1000 };
    const photo = { type: 'photo', name: 'shown', timestamp: 2000, detail: { credit: 'Ada' } };

    await logEvent(tab);

    const added = await addEvents([tab, photo, { type: 'broken' }, null]);

    expect(await getEvents()).toEqual([tab, photo]);

    await removeEvents(added);
    expect(await getEvents()).toEqual([tab]);
  });

  it('keeps what an event is about once, for as long as an event needs it', async () => {
    const { addEvents, exportEvents, getEvents, logEvent } =
      await import('@/features/stats/api/history');

    const at = (date: string) => new Date(date).getTime();
    const about = (timestamp: number, credit: string) => {
      return { type: 'photo', name: 'shown', timestamp, detail: { credit } };
    };

    await logEvent(about(at('2024-11-01'), 'Ada'));
    await logEvent(about(at('2024-12-01'), 'Bea'));
    await logEvent(about(at('2026-01-01'), 'Ada'));
    await logEvent(about(at('2026-03-01'), 'Ada'));

    const exported = await exportEvents();

    expect(Object.values(exported.details)).toEqual([{ credit: 'Ada' }]);
    expect((await getEvents()).map(({ detail }) => detail?.credit)).toEqual(['Ada', 'Ada']);

    vi.resetModules();
    vi.stubGlobal('indexedDB', new IDBFactory());

    const fresh = await import('@/features/stats/api/history');

    await fresh.addEvents(exported.events, exported.details);

    expect(await fresh.getEvents()).toEqual([
      about(at('2026-01-01'), 'Ada'),
      about(at('2026-03-01'), 'Ada'),
    ]);

    expect(await addEvents(exported.events, exported.details)).toEqual([]);
  });

  it('counts one kind of event in each period', async () => {
    const { countEvents, logEvent } = await import('@/features/stats/api/history');

    for (const timestamp of [999, 1000, 1999, 2000, 3000]) {
      await logEvent({ type: 'tab-load', name: 'new-tab', timestamp });
    }

    await logEvent({ type: 'feature', name: 'search', timestamp: 1500 });

    expect(await countEvents('tab-load', 'new-tab', [1000, 2000, 3000])).toEqual([2, 1]);
    expect(await countEvents('feature', 'search', [1000, 3000])).toEqual([1]);
  });

  it('drops events that are more than fourteen months old', async () => {
    const { getEvents, logEvent } = await import('@/features/stats/api/history');
    const at = (date: string) => new Date(date).getTime();

    await logEvent({ type: 'tab-load', name: 'new-tab', timestamp: at('2025-03-01') });
    await logEvent({ type: 'tab-load', name: 'new-tab', timestamp: at('2025-06-01') });
    await logEvent({ type: 'tab-load', name: 'new-tab', timestamp: at('2026-06-01') });

    expect((await getEvents()).map(({ timestamp }) => timestamp)).toEqual([
      at('2025-06-01'),
      at('2026-06-01'),
    ]);
  });

  it('keeps events from the first version and drops its sessions', async () => {
    const old = await openDB('MueStats', 1, {
      upgrade(db) {
        db.createObjectStore('events', { autoIncrement: true }).createIndex(
          'timestamp',
          'timestamp',
        );

        db.createObjectStore('sessions', { keyPath: 'tabId' });
      },
    });

    await old.add('events', { type: 'tab-load', name: 'new-tab', timestamp: 1000, xp: 5 });
    old.close();

    const { getEvents } = await import('@/features/stats/api/history');

    expect(await getEvents()).toHaveLength(1);

    const upgraded = await openDB('MueStats');

    expect([...upgraded.objectStoreNames]).toEqual(['details', 'events']);
  });
});
