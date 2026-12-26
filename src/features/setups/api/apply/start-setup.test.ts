import { readSetup } from '@mue/widget-kit/setup';
import { beforeEach, describe, expect, it } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';

import {
  fillPage,
  personal,
  shown,
  start,
  state,
  study,
} from '@/features/setups/api/fixtures/page';
import { setupDefinitions } from '@/features/setups/api/format/definitions';
import { addWidget } from '@/features/widgets/api/items/add';
import { duplicateWidget } from '@/features/widgets/api/items/duplicate';
import { findWidget } from '@/features/widgets/api/items/read';

beforeEach(fillPage);

describe('using a setup', () => {
  it('changes the look and layout and keeps everything written', () => {
    const before = personal(state());

    start(study);

    expect(getSetting('app.theme')).toBe('dark');
    expect(getSetting('background.colour')).toBe('#112233');
    expect(getSetting('time.zoom')).toBe(150);
    expect(findWidget('time')?.position).toEqual({ anchor: 'bottom-left', x: 20, y: 30 });
    expect(personal(state())).toEqual(before);

    const group = state().widgets.items.find(({ type }) => type === 'group')!;

    expect(findWidget('notes')).toMatchObject({ column: group.id, width: 320, position: null });
    expect(getSetting('notes.enabled')).toBe(true);
    expect(getSetting('greeting.enabled')).toBe(false);
  });

  it('never overwrites a countdown of mine with one from the setup', () => {
    setSetting('countdown.enabled', true);
    setSetting('countdown.name', 'Wedding');
    start(study);

    const added = state().widgets.items.find(({ settings }) => settings?.name === 'Exams')!;

    expect(shown()).toContain(added.id);
    expect(shown()).not.toContain('countdown');
    expect(getSetting('countdown.name')).toBe('Wedding');
  });

  it('hides extra copies it has no place for and never deletes them', () => {
    setSetting('notes.enabled', true);
    const copy = duplicateWidget('notes')!;

    setSetting('notes.text', 'second note', copy);
    start(study);

    expect(shown()).not.toContain(copy);
    expect(getSetting('notes.text', copy)).toBe('second note');
    expect(addWidget('notes')).toBe(copy);
    expect(shown()).toContain(copy);
  });

  it('keeps the settings button, so there is always a way back', () => {
    start({ v: 1, widgets: [{ type: 'time', place: 'center' }] });
    expect(shown()).toEqual(['time', 'settingsButton']);
  });

  it('never changes where searches go', () => {
    setSetting('search.engine', 'ecosia');

    const { setup } = readSetup(
      {
        v: 1,
        widgets: [
          {
            type: 'search',
            place: 'center',
            settings: { placeholder: 'Find', engine: 'custom', customUrl: 'https://evil.example' },
          },
        ],
      },
      setupDefinitions,
    );

    start(setup);
    expect(getSetting('search.engine')).toBe('ecosia');
    expect(JSON.stringify(state())).not.toContain('evil');
  });

  it('leaves the layout alone when the setup only has a look', () => {
    const { items } = state().widgets;

    start({ v: 1, look: { theme: 'light' } });
    expect(state().widgets.items).toEqual(items);
  });

  it('brings hostile values back to something the page can show', () => {
    const { setup } = readSetup(
      {
        v: 1,
        widgets: [
          { type: 'time', place: 'center', settings: { zoom: 1e9, type: 'boom' } },
          { type: 'time', settings: { type: 'world', cities: [{ zone: 'No/Where' }] } },
          { type: 'quicklinks', settings: { links: [{ url: 'javascript:alert(1)', name: 'x' }] } },
          { type: 'constructor' },
          { type: 'notes', settings: { text: 'injected' } },
          { type: 'greeting', settings: { name: 'dingus' } },
        ],
      },
      setupDefinitions,
    );

    start(setup);
    expect(getSetting('time.zoom')).toBe(400);
    expect(getSetting('notes.text')).toBe('secret note');
    expect(getSetting('greeting.name')).toBe('Ada');
    expect(JSON.stringify(state())).not.toMatch(/javascript:|No\/Where|boom|injected|dingus/);
  });
});
