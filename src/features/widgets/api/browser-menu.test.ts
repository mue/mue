import type { MouseEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { shiftForBrowserMenu } from '@/features/widgets/api/browser-menu';

const skipsMenu = (shiftKey: boolean, button: number) => {
  const stopPropagation = vi.fn();

  shiftForBrowserMenu({ shiftKey, button, stopPropagation } as unknown as MouseEvent);

  return stopPropagation.mock.calls.length > 0;
};

describe('shiftForBrowserMenu', () => {
  it('leaves a right-click with Shift to the browser', () => {
    expect(skipsMenu(true, 2)).toBe(true);
  });

  it('keeps the menu for a plain right-click', () => {
    expect(skipsMenu(false, 2)).toBe(false);
  });

  it('keeps the menu when Shift+F10 opens it', () => {
    expect(skipsMenu(true, 0)).toBe(false);
  });
});
