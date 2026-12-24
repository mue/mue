import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { nearestBox, startSpatialNavigation, type Box } from '@/lib/spatial-navigation';

const box = (left: number, top: number, width = 100, height = 40): Box => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

describe('nearestBox', () => {
  const from = box(200, 200);

  it('picks the closest box in each direction', () => {
    const boxes = [box(200, 100), box(200, 300), box(50, 200), box(350, 200), box(200, 500)];

    expect(nearestBox(from, boxes, 'up')).toBe(0);
    expect(nearestBox(from, boxes, 'down')).toBe(1);
    expect(nearestBox(from, boxes, 'left')).toBe(2);
    expect(nearestBox(from, boxes, 'right')).toBe(3);
  });

  it('prefers the next row over a further one that lines up', () => {
    expect(nearestBox(from, [box(200, 500), box(500, 260)], 'down')).toBe(1);
  });

  it('only looks along the same line when asked', () => {
    expect(nearestBox(from, [box(400, 400)], 'right', true)).toBe(-1);
    expect(nearestBox(from, [box(400, 400)], 'right')).toBe(0);
  });

  it('finds nothing past the edge', () => {
    expect(nearestBox(from, [box(200, 100)], 'down')).toBe(-1);
  });
});

describe('startSpatialNavigation', () => {
  let stop: () => void;

  const press = (key: string, options: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...options,
    });

    (document.activeElement ?? document.body).dispatchEvent(event);
    return event;
  };

  const byId = (id: string) => document.getElementById(id) as HTMLInputElement;

  beforeEach(() => {
    document.body.innerHTML = `
      <button id="top" data-at="0,0"></button>
      <input id="text" value="abc" data-at="0,100" />
      <input id="range" type="range" data-at="0,200" />
      <input id="radio" type="radio" data-at="0,300" />
      <button id="side" data-at="300,100"></button>
      <div role="menu"><button id="item" data-at="0,400"></button></div>
    `;

    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const [left = 0, top = 0] = (this.dataset.at ?? '0,0').split(',').map(Number);

      const [width = 100, height = 40] = (this.dataset.size ?? '100,40').split(',').map(Number);

      return new DOMRect(left, top, width, height);
    });

    HTMLElement.prototype.checkVisibility = () => true;
    HTMLElement.prototype.scrollIntoView = () => {};
    stop = startSpatialNavigation();
  });

  afterEach(() => {
    stop();
    vi.restoreAllMocks();
  });

  it('moves between controls', () => {
    byId('top').focus();
    press('ArrowDown');
    expect(document.activeElement?.id).toBe('text');
  });

  it('keeps arrows inside text until the cursor reaches the end', () => {
    byId('text').focus();
    byId('text').setSelectionRange(1, 1);
    press('ArrowRight');
    expect(document.activeElement?.id).toBe('text');

    byId('text').setSelectionRange(3, 3);
    press('ArrowRight');
    expect(document.activeElement?.id).toBe('side');
  });

  it('reaches controls that stay hidden until focused', () => {
    byId('top').insertAdjacentHTML(
      'afterend',
      '<button id="skip" data-at="200,10" data-size="1,1"></button>',
    );

    byId('top').focus();
    press('ArrowRight');
    expect(document.activeElement?.id).toBe('skip');
  });

  it('leaves left and right to sliders', () => {
    byId('range').focus();
    expect(press('ArrowRight').defaultPrevented).toBe(false);

    press('ArrowDown');
    expect(document.activeElement?.id).toBe('radio');
  });

  it('selects a choice with Enter, not by passing over it', () => {
    byId('range').focus();
    press('ArrowDown');
    expect(byId('radio').checked).toBe(false);

    press('Enter');
    expect(byId('radio').checked).toBe(true);
  });

  it('ignores menus and modified keys', () => {
    byId('item').focus();
    expect(press('ArrowUp').defaultPrevented).toBe(false);

    byId('top').focus();
    expect(press('ArrowDown', { shiftKey: true }).defaultPrevented).toBe(false);
  });
});
