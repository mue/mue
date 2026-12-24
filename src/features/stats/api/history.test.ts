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

    expect([...upgraded.objectStoreNames]).toEqual(['events']);
  });
});
