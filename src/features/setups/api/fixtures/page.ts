import type { Setup } from '@mue/widget-kit/setup';
import { vi } from 'vitest';

import { setSetting, settingsStore, type Settings } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import type { MarketplaceItem } from '@/features/marketplace/types';
import { startSetup } from '@/features/setups/api/apply/start-setup';
import { isShown } from '@/features/widgets/api/items/read';

export const state = () => settingsStore.getState();

export const shown = () => {
  return state()
    .widgets.items.filter((item) => isShown(state(), item))
    .map(({ id }) => id);
};

export const pack = (setup: Setup, id = 'study'): MarketplaceItem => {
  return { id, name: id, type: 'settings', setup };
};

export const start = (setup: Setup, id?: string) => startSetup(pack(setup, id), setup, []);

export const study: Setup = {
  v: 1,
  look: { theme: 'dark', background: { type: 'colour', colour: '#112233', blur: 4 } },
  widgets: [
    { type: 'time', place: ['bottom-left', 20, 30], settings: { zoom: 150 } },
    {
      type: 'group',
      place: ['right', 24, 0],
      items: [
        { type: 'countdown', settings: { name: 'Exams', date: '2027-05-10' } },
        { type: 'notes', width: 320 },
      ],
    },
  ],
};

export function fillPage() {
  resetStorage();
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('{}'))),
  );

  setSetting('greeting.name', 'Ada');
  setSetting('greeting.birthday.date', '1990-01-01');
  setSetting('app.language', 'fr');
  setSetting('app.customCss', 'body { color: red }');
  setSetting('weather.location', { name: 'Paris' });
  setSetting('notes.text', 'secret note');
  setSetting('todo.items', [{ value: 'secret todo', done: false }]);
}

export const personal = ({ app, greeting, notes, todo, weather, quicklinks }: Settings) => [
  app.language,
  app.customCss,
  greeting.name,
  greeting.birthday,
  notes.text,
  todo.items,
  weather.location,
  quicklinks.links,
];
