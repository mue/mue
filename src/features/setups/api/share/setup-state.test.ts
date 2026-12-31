import { decodeSetup, encodeSetup } from '@mue/widget-kit/link';
import { createSetup, readSetup } from '@mue/widget-kit/setup';
import { beforeEach, describe, expect, it } from 'vitest';

import { resetSetting, setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { fillPage, start, state, study } from '@/features/setups/api/fixtures/page';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { setupState } from '@/features/setups/api/share/setup-state';

beforeEach(fillPage);

describe('sharing', () => {
  it('never lets anything private out, whatever is ticked', () => {
    setSetting('search.engine', 'custom');
    setSetting('search.customUrl', 'https://secret.example/?q=');
    setSetting('notes.enabled', true);
    setSetting('todo.enabled', true);
    setSetting('weather.enabled', true);

    const everything = state().widgets.items.flatMap(({ id, type }) => {
      return Object.keys(state()[type]).map((key) => `${id}:${key}`);
    });

    const setup = createSetup(setupState(state()), setupDefinitions, { content: everything });

    expect(JSON.stringify(setup)).not.toMatch(/Ada|1990|"fr"|color: red|Paris|secret/);
  });

  it('looks the same after a round trip', () => {
    start(study);
    const setup = createSetup(setupState(state()), setupDefinitions);

    resetStorage();
    start(readSetup(setup, setupDefinitions).setup, 'copy');

    const again = createSetup(setupState(state()), setupDefinitions);

    expect(again).toEqual(setup);
  });

  it('carries every part of the look through a link', () => {
    setSetting('app.theme', 'dark');
    setSetting('app.themeWidgets', false);
    setSetting('app.widgetSize', 130);
    setSetting('app.surface.background', 'none');
    setSetting('background.fit', 'fit');
    setSetting('background.movingSpeed', 'fast');
    setSetting('background.photoMap', false);
    setSetting('background.mapCrosshair', true);
    setSetting('photoInfo.layout', 'compact');
    setSetting('photoInfo.title', false);
    setSetting('photoInfo.surface.custom', true);
    setSetting('photoInfo.surface.background', 'none');
    setSetting('photoInfo.css', 'color: red');
    setSetting('quote.type', 'custom');
    setSetting('quote.custom', [{ quote: 'Mine', author: 'Me', person: 'none' }]);

    const content = state().widgets.items.flatMap(({ id }) => [`${id}:type`, `${id}:custom`]);
    const setup = createSetup(setupState(state()), setupDefinitions, { content });
    const code = encodeSetup(setup);

    resetStorage();
    resetSetting('photoInfo.css');
    start(decodeSetup(code, setupDefinitions).setup, 'copy');

    expect(state().app).toMatchObject({ theme: 'dark', themeWidgets: false, widgetSize: 130 });
    expect(state().app.surface.background).toBe('none');
    expect(state().background).toMatchObject({
      fit: 'fit',
      movingSpeed: 'fast',
      photoMap: false,
      mapCrosshair: true,
    });
    expect(state().photoInfo).toMatchObject({
      layout: 'compact',
      title: false,
      surface: { custom: true, background: 'none' },
      css: '',
    });
    expect(JSON.stringify(state().widgets.items)).toContain('"person":"none"');
  });
});
