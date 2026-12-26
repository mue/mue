import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetSection, setSetting } from '@/lib/settings';
import { countDialog, setKeybindHelp, setMaximised, uiStore } from '@/lib/ui';

import { comboOf, isBrowserKey } from '@/features/keybinds/keys';
import { startKeybinds } from '@/features/keybinds/listen';
import { KEYBIND_ACTIONS, keybindSettings } from '@/features/keybinds/settings';
import { pomodoroState } from '@/features/pomodoro/state';
import { inShownOrder } from '@/features/quicklinks/api/links/shown-order';

const key = (name: string, options: KeyboardEventInit = {}) => {
  return new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...options });
};

const press = (name: string, options?: KeyboardEventInit) => {
  return document.body.dispatchEvent(key(name, options));
};

describe('comboOf', () => {
  it('names a key with its modifiers in one order', () => {
    expect(comboOf(key('k'))).toBe('K');
    expect(comboOf(key('K', { shiftKey: true, ctrlKey: true }))).toBe('Ctrl+Shift+K');
    expect(comboOf(key(' ', { ctrlKey: true }))).toBe('Ctrl+Space');
  });

  it('leaves out Shift when it is only there to type the symbol', () => {
    expect(comboOf(key('?', { shiftKey: true }))).toBe('?');
    expect(comboOf(key('/', { shiftKey: true, code: 'Digit7' }))).toBe('/');
  });

  it('uses the key itself with Alt and in other alphabets', () => {
    expect(comboOf(key('˚', { altKey: true, code: 'KeyK' }))).toBe('Alt+K');
    expect(comboOf(key('ь', { code: 'KeyM' }))).toBe('M');
    expect(comboOf(key('m', { code: 'Semicolon' }))).toBe('M');
  });

  it('leaves modifiers and the keys for moving around alone', () => {
    expect(comboOf(key('Control', { ctrlKey: true }))).toBeNull();
    expect(comboOf(key('Tab', { shiftKey: true }))).toBeNull();
    expect(comboOf(key('ArrowUp'))).toBeNull();
    expect(comboOf(key('Escape'))).toBeNull();
  });
});

describe('default keys', () => {
  it('are all set, different and free in the browser', () => {
    const keys = KEYBIND_ACTIONS.map((action) => keybindSettings[action]);

    expect(new Set(keys).size).toBe(Object.keys(keybindSettings).length - 2);
    expect(keys.filter((combo) => !combo || isBrowserKey(combo) || /^\d$/.test(combo))).toEqual([]);
  });

  it('refuses the keys a browser needs', () => {
    expect(['Ctrl+C', 'Meta+V', 'Ctrl+Shift+T', 'Ctrl+1', 'F5'].every(isBrowserKey)).toBe(true);
    expect(['C', 'Shift+F', 'Alt+K', 'F2'].some(isBrowserKey)).toBe(false);
  });
});

describe('pressing a key', () => {
  let stop = () => {};

  const maximised = () => uiStore.getState().maximised;

  beforeEach(() => {
    resetSection('keybinds');
    setMaximised(false);
    window.location.hash = '';
    stop = startKeybinds();
  });

  afterEach(() => {
    stop();
    setKeybindHelp(false);
    resetSection('maximise');
    resetSection('pomodoro');
    resetSection('quicklinks');
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('works without the button on the page', () => {
    setSetting('maximise.enabled', false);
    press('m');
    expect(maximised()).toBe(true);

    press('m', { repeat: true });
    press('m', { ctrlKey: true });
    expect(maximised()).toBe(true);

    press('m');
    expect(maximised()).toBe(false);
  });

  it('can be changed, removed and turned off', () => {
    setSetting('keybinds.maximise', 'X');
    press('m');
    expect(maximised()).toBe(false);

    press('x');
    expect(maximised()).toBe(true);

    setSetting('keybinds.enabled', false);
    press('x');
    expect(maximised()).toBe(true);
  });

  it('does nothing while typing, in a menu or in a dialog', () => {
    document.body.innerHTML = '<input type="text" /><div role="menu"><button></button></div>';
    document.querySelector('input')!.dispatchEvent(key('m'));
    document.querySelector('button')!.dispatchEvent(key('m'));

    const close = countDialog();

    press('m');
    close();
    expect(maximised()).toBe(false);

    press('m');
    expect(maximised()).toBe(true);
  });

  it('opens and closes settings, but leaves the layout editor alone', () => {
    press('s');
    expect(window.location.hash).toBe('#/settings');

    press('m');
    expect(maximised()).toBe(false);

    press('s');
    expect(window.location.hash).toBe('#/');

    press('e');
    press('s');
    expect(window.location.hash).toBe('#/edit');
  });

  it('shows the list of keys and closes it with the same key', () => {
    press('?', { shiftKey: true });
    expect(uiStore.getState().keybindHelp).toBe(true);

    const close = countDialog();

    press('m');
    press('?', { shiftKey: true });
    close();

    expect(maximised()).toBe(false);
    expect(uiStore.getState().keybindHelp).toBe(false);
  });

  it('starts the timer only when it is on the page', () => {
    press('p');
    expect(pomodoroState.getState().timers.pomodoro).toBeUndefined();

    setSetting('pomodoro.enabled', true);
    press('p');
    expect(pomodoroState.getState().timers.pomodoro?.endsAt).toBeGreaterThan(Date.now());

    press('p');
    expect(pomodoroState.getState().timers.pomodoro?.endsAt).toBeNull();
  });

  it('opens quick links by number unless the number is used for something else', () => {
    const opened: string[] = [];

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      opened.push(this.href);
    });

    setSetting('quicklinks.enabled', true);
    setSetting('quicklinks.links', [
      { key: 'a', name: 'A', url: 'https://a.test/' },
      { key: 'b', name: 'B', url: 'https://b.test/' },
    ] as never);

    press('2');
    press('3');
    expect(opened).toEqual(['https://b.test/']);

    setSetting('keybinds.maximise', '1');
    press('1');
    expect(opened).toHaveLength(1);
    expect(maximised()).toBe(true);
  });
});

describe('inShownOrder', () => {
  it('puts links outside groups first, as the page does', () => {
    const links = [{ id: 1, groupId: 'b' }, { id: 2 }, { id: 3, groupId: 'a' }];
    const groups = [{ id: 'a' }, { id: 'b' }];

    expect(inShownOrder(links, groups, true).map(({ id }) => id)).toEqual([2, 3, 1]);
    expect(inShownOrder(links, groups, false)).toBe(links);
  });

  it('puts a link first when its group is gone', () => {
    const links = [
      { id: 1, groupId: 'a' },
      { id: 2, groupId: 'gone' },
    ];

    expect(inShownOrder(links, [{ id: 'a' }], true).map(({ id }) => id)).toEqual([2, 1]);
  });
});
