import 'fake-indexeddb/auto';
import { beforeEach, expect, it, vi } from 'vitest';

import type { StoredValues } from '@/lib/storage/backend';

const DAY = 24 * 60 * 60 * 1000;

const area = vi.hoisted(() => ({ stored: {} as Record<string, unknown>, failing: false }));

vi.mock('@/lib/storage/backend', () => ({
  isExtension: true,
  backend: {
    load: async () => ({ ...area.stored }),
    subscribe: () => () => {},
    async write(set: StoredValues, removed: string[]) {
      if (area.failing) {
        throw new Error('closed');
      }

      Object.assign(area.stored, set);

      for (const key of removed) {
        delete area.stored[key];
      }
    },
  },
}));

async function start() {
  vi.resetModules();

  const { initSettings } = await import('@/lib/settings/init');

  await initSettings();
}

beforeEach(() => {
  vi.useRealTimers();
  area.stored = {};
  area.failing = false;
  localStorage.clear();
  localStorage.setItem('greetingName', 'Ada');
  localStorage.setItem('customBackground', '["data:image/png;base64,AAAA","https://a.com/1.png"]');
  localStorage.setItem('showWelcome', 'false');
});

it('can start over when the first start was interrupted', async () => {
  area.failing = true;
  await expect(start()).rejects.toThrow('closed');
  expect(localStorage.getItem('greetingName')).toBe('Ada');

  area.failing = false;
  await start();
  expect(area.stored['settings:greeting']).toMatchObject({ name: 'Ada' });
});

it('moves uploaded photos once, however often it starts over', async () => {
  area.failing = true;
  await start().catch(() => {});
  area.failing = false;
  await start();

  const { getAllBackgrounds } =
    await import('@/features/background/api/own-photos/custom-background-db');

  const stored = await getAllBackgrounds();

  expect(stored.map(({ file, url }) => file?.type ?? url)).toEqual([
    'image/png',
    'https://a.com/1.png',
  ]);
});

it('keeps the old settings for 30 days, then removes them', async () => {
  await start();
  area.stored['settings:greeting'] = { name: 'Changed' };
  await start();

  expect(area.stored['settings:greeting']).toEqual({ name: 'Changed' });
  expect(localStorage.getItem('greetingName')).toBe('Ada');

  vi.setSystemTime(Date.now() + 31 * DAY);
  await start();

  expect(localStorage.getItem('greetingName')).toBeNull();
  expect(area.stored).not.toHaveProperty('state:upgradedAt');
  expect(area.stored['settings:greeting']).toEqual({ name: 'Changed' });
});
