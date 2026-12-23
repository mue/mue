const KEEPS_MENU = 'a, textarea, input:not([data-widget-menu]:placeholder-shown)';

export const keepsBrowserMenu = (target: EventTarget) => {
  return (
    (target instanceof Element && target.closest(KEEPS_MENU) !== null) ||
    getSelection()?.isCollapsed === false
  );
};
