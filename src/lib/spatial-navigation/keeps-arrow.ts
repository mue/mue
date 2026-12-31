import { isVertical, type Direction } from '@/lib/spatial-navigation/boxes';

const OWN_ARROWS =
  '[role="menu"], [role="listbox"], [role="grid"], [cmdk-root], [data-widget-box], [data-dragging], [data-own-arrows]';

const TEXT_TYPES = ['text', 'search', 'url', 'tel', 'password', 'email', 'number'];
const DATE_TYPES = ['date', 'time', 'datetime-local', 'month', 'week'];

export function keepsArrow(active: Element, direction: Direction) {
  if (active.closest(OWN_ARROWS)) {
    return true;
  }

  if (active instanceof HTMLTextAreaElement) {
    const { selectionStart, selectionEnd, value } = active;
    const leaves =
      (direction === 'up' && selectionEnd === 0) ||
      (direction === 'down' && selectionStart === value.length);

    return !leaves;
  }

  if (active instanceof HTMLSelectElement) {
    return true;
  }

  if (!(active instanceof HTMLInputElement)) {
    return false;
  }

  if (DATE_TYPES.includes(active.type)) {
    return true;
  }

  if (isVertical(direction)) {
    return false;
  }

  if (TEXT_TYPES.includes(active.type)) {
    const { selectionStart, selectionEnd, value } = active;

    return direction === 'left' ? selectionEnd !== 0 : selectionStart !== value.length;
  }

  return active.type === 'range';
}
