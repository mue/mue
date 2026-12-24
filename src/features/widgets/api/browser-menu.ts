import type { MouseEvent } from 'react';

const RIGHT_BUTTON = 2;
const KEEPS_MENU = 'a, textarea, input:not([data-widget-menu]:placeholder-shown)';

export const keepsBrowserMenu = (target: EventTarget) => {
  return (
    (target instanceof Element && target.closest(KEEPS_MENU) !== null) ||
    getSelection()?.isCollapsed === false
  );
};

export const shiftForBrowserMenu = (event: MouseEvent) => {
  if (event.shiftKey && event.button === RIGHT_BUTTON) {
    event.stopPropagation();
  }
};
