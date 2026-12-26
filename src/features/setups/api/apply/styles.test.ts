import { createSetup, readSetup } from '@mue/widget-kit/setup';
import { describe, expect, it } from 'vitest';

import { schema, type Settings } from '@/lib/settings';

import { widgetStylesChanged } from '@/features/settings/api/look/load';
import { applySetup } from '@/features/setups/api/apply/apply';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { restoreSnapshot, takeSnapshot } from '@/features/setups/api/go-back/snapshot';
import { setupState } from '@/features/setups/api/share/setup-state';

const STYLES = '[data-widget-type="time"] { color: red; }';

const mine: Settings = { ...schema, app: { ...schema.app, customCss: 'body { color: blue }' } };
const { state: used } = applySetup(mine, { v: 1, look: { styles: STYLES } });

describe('styles in a setup', () => {
  it('are kept apart from the CSS someone wrote', () => {
    expect(used.app.styles).toBe(STYLES);
    expect(used.app.customCss).toBe('body { color: blue }');
  });

  it('go when the setup is left', () => {
    expect(restoreSnapshot(used, takeSnapshot(mine), { added: {} }).app.styles).toBe('');
  });

  it('go when another setup without them is used', () => {
    expect(applySetup(used, { v: 1, look: { theme: 'dark' } }).state.app.styles).toBe('');
  });

  it('are shared, without the CSS people wrote for the page or a widget', () => {
    const state = { ...used, time: { ...used.time, css: 'color: green' } };
    const text = JSON.stringify(createSetup(setupState(state), setupDefinitions));

    expect(text).toContain('color: red');
    expect(text).not.toMatch(/blue|green/);
  });

  it('share the page background, and refuse one that loads something', () => {
    const surface = { ...schema.app.surface, background: 'solid' as const, colour: '#ff0000' };
    const state = { ...schema, app: { ...schema.app, surface } };
    const { look } = createSetup(setupState(state), setupDefinitions);

    expect(look?.surface).toEqual({ background: 'solid', colour: '#ff0000' });

    expect(
      readSetup({ v: 1, look: { surface: { colour: 'url(https://example.com)' } } }).setup.look,
    ).toBeUndefined();
  });
});

it('notices when the font, colour or CSS of a widget changes', () => {
  expect(widgetStylesChanged(schema, { ...schema, time: { ...schema.time, zoom: 50 } })).toBe(
    false,
  );
  expect(widgetStylesChanged(schema, { ...schema, todo: { ...schema.todo, css: 'a' } })).toBe(true);
});
