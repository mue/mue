import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearEventLog, getEvents, getSessions, logEvent } from '@/features/stats/api/event-log';

beforeEach(() => clearEventLog());

describe('event log', () => {
  it('stores events and filters them by time', async () => {
    await logEvent({ type: 'tab-load', name: 'new-tab', timestamp: 1000, xp: 5, tabId: 'a' });
    await logEvent({ type: 'feature', name: 'search', timestamp: 5000, xp: 10, tabId: 'a' });
    await logEvent({ type: 'feature', name: 'search', timestamp: 9000, xp: 10, tabId: 'b' });

    expect((await getEvents()).map((event) => event.timestamp)).toEqual([1000, 5000, 9000]);
    expect((await getEvents(2000, 9000)).map((event) => event.tabId)).toEqual(['a', 'b']);
  });

  it('keeps one session per tab', async () => {
    await logEvent({ type: 'tab-load', name: 'new-tab', timestamp: 1000, xp: 5, tabId: 'a' });
    await logEvent({ type: 'setting', name: 'theme', timestamp: 4000, xp: 1, tabId: 'a' });

    expect(await getSessions()).toEqual([
      { tabId: 'a', startTime: 1000, endTime: 4000, duration: 3000, eventCount: 2, totalXp: 6 },
    ]);
    await clearEventLog();
    expect(await getSessions()).toEqual([]);
  });
});
