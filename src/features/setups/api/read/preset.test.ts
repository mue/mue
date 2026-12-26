import { beforeEach, describe, expect, it } from 'vitest';

import { getSetting, setSetting, settingsStore } from '@/lib/settings';

import { uninstall } from '@/features/marketplace/api/install/uninstall';
import { updateLibrary } from '@/features/marketplace/library';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { startSetup } from '@/features/setups/api/apply/start-setup';
import { fillPage, personal, shown, start, state } from '@/features/setups/api/fixtures/page';
import presets from '@/features/setups/api/read/fixtures/presets.json';
import { setupFromPreset, setupOf } from '@/features/setups/api/read/preset';
import { duplicateWidget } from '@/features/widgets/api/items/duplicate';
import { findWidget } from '@/features/widgets/api/items/read';

beforeEach(fillPage);

describe('presets from 7.x', () => {
  it.each(Object.entries(presets))('takes only the look and layout of %s', (_, preset) => {
    const item = preset as unknown as MarketplaceItem;
    const before = personal(state());

    startSetup(item, setupOf(item, state()), []);
    expect(personal(state())).toEqual(before);
    expect(JSON.stringify(state())).not.toMatch(/dingus|1970|Recife|imgur/);
  });

  it('keeps settings the preset does not mention', () => {
    setSetting('app.textShadow', 'old');
    const setup = setupFromPreset(
      { name: 'Dark', type: 'settings', settings: { theme: 'dark', zoomClock: '150' } },
      state(),
    );

    start(setup);
    expect(getSetting('app.theme')).toBe('dark');
    expect(getSetting('app.textShadow')).toBe('old');
    expect(getSetting('time.zoom')).toBe(150);
    expect(shown()).toContain('greeting');
  });

  it('gives back what a preset installed before this version took', () => {
    const item = {
      name: 'Old',
      type: 'settings',
      settings: { theme: 'dark', greetingName: 'dingus', notes: '', order: '["time"]' },
    };

    const copy = duplicateWidget('notes')!;
    const backup = state();

    updateLibrary({ installed: [item], presetBackup: backup });
    settingsStore.setState({
      app: { ...backup.app, theme: 'dark' },
      greeting: { ...backup.greeting, name: 'dingus' },
      notes: { ...backup.notes, text: 'written since' },
      widgets: { ...backup.widgets, items: backup.widgets.items.filter(({ id }) => id !== copy) },
    });

    uninstall('Old');
    expect(getSetting('app.theme')).toBe('auto');
    expect(getSetting('greeting.name')).toBe('Ada');
    expect(getSetting('notes.text')).toBe('written since');
    expect(findWidget(copy)).toBeDefined();
  });
});
