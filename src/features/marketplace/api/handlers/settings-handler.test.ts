import { beforeEach, expect, it } from 'vitest';

import { getSetting, setSetting, settingsStore } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { settingsHandler } from '@/features/marketplace/api/handlers/settings-handler';
import type { MarketplaceItem } from '@/features/marketplace/types';
import { findWidget, placeAll } from '@/features/widgets/api/items';

beforeEach(() => resetStorage());

it('applies navbar settings from a 7.x preset without moving the buttons', () => {
  const position = { anchor: 'left', x: 5, y: 6 } as const;
  const before = settingsStore.getState();

  placeAll({ refresh: position });
  setSetting('maximise.hover', true);

  const customised = settingsStore.getState();

  const preset = {
    name: 'Preset',
    type: 'settings',
    settings: {
      view: 'false',
      zoomNavbar: '150',
      appsEnabled: 'true',
      applinks: '[{"name":"Mail","url":"https://mail.test","key":"1"}]',
    },
  } as unknown as MarketplaceItem;

  settingsHandler.install(preset, { enabled: true });

  expect(getSetting('refresh')).toEqual({ ...before.refresh, zoom: 150 });
  expect(getSetting('maximise')).toEqual({ enabled: false, zoom: 150, hover: true });
  expect(findWidget('refresh')?.position).toEqual(position);
  expect(getSetting('quicklinks.links', 'quicklinks-apps')).toMatchObject([{ name: 'Mail' }]);

  settingsHandler.uninstall({} as MarketplaceItem);
  expect(settingsStore.getState()).toEqual(customised);
});
