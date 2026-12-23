import { beforeEach, describe, expect, it } from 'vitest';

import { getSetting, setSetting, settingsStore } from '@/lib/settings';

import { findWidget, removeWidget, updateWidget } from '@/features/widgets/api/items';
import { createUndo, type Undo } from '@/features/widgets/editor/undo';

let undo: Undo;

const place = (x: number) => updateWidget('time', { position: { anchor: 'top', x, y: 0 } });
const x = () => findWidget('time')?.position?.x;

beforeEach(() => {
  settingsStore.reset();
  undo = createUndo();
  undo.record(true);
  return undo.watch();
});

describe('editor undo', () => {
  it('treats everything within one gesture as a single step', () => {
    place(1);
    place(2);
    undo.startStep();
    place(3);

    undo.undo();
    expect(x()).toBe(2);
    undo.undo();
    expect(x()).toBeUndefined();
    undo.redo();
    undo.redo();
    expect(x()).toBe(3);
  });

  it('brings back a removed widget and its settings', () => {
    setSetting('time.zoom', 150);
    undo.startStep();
    removeWidget('time');
    expect(getSetting('time.enabled')).toBe(false);
    undo.undo();
    expect(getSetting('time.enabled')).toBe(true);
    expect(getSetting('time.zoom')).toBe(150);
  });

  it('drops the redo steps after a new change', () => {
    place(1);
    undo.undo();
    undo.startStep();
    place(5);
    undo.redo();
    expect(x()).toBe(5);
    expect(undo.steps.getState().future).toHaveLength(0);
  });

  it('keeps single actions made outside the editor', () => {
    undo.record(false);
    undo.run(() => removeWidget('time'));
    expect(getSetting('time.enabled')).toBe(false);
    undo.undo();
    expect(getSetting('time.enabled')).toBe(true);
  });

  it('forgets its steps when widgets change outside the editor', () => {
    place(1);
    undo.record(false);
    setSetting('time.zoom', 150);
    expect(undo.steps.getState().past).toHaveLength(0);
    undo.undo();
    expect(getSetting('time.zoom')).toBe(150);
  });

  it('leaves other settings alone', () => {
    place(1);
    setSetting('app.theme', 'light');
    undo.undo();
    expect(getSetting('app.theme')).toBe('light');
  });
});
