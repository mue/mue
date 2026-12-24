import type { PointerEvent } from 'react';

const GROWTH = 0.3;
const REACH = 2.4;

export const DOCK_ICON =
  'pointer-events-none inline-flex origin-bottom scale-(--dock,1) transition-[scale] duration-150 ease-out group-focus-visible/link:scale-130 motion-reduce:scale-none! in-[.no-animations]:scale-none!';

export function dockScale(distance: number) {
  if (distance >= REACH) {
    return 1;
  }

  return 1 + (GROWTH * (1 + Math.cos((Math.PI * distance) / REACH))) / 2;
}

const iconsIn = (list: HTMLElement) => list.querySelectorAll<HTMLElement>('[data-dock]');

export function growNear(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') {
    return;
  }

  const { clientX, clientY } = event;

  const scales = [...iconsIn(event.currentTarget)].map((icon) => {
    const { left, top, width, height } = icon.parentElement!.getBoundingClientRect();
    const distance = Math.hypot(clientX - left - width / 2, clientY - top - height / 2);

    return [icon, dockScale(distance / Math.max(width, height))] as const;
  });

  for (const [icon, scale] of scales) {
    icon.style.setProperty('--dock', scale.toFixed(3));
  }
}

export function settle(event: PointerEvent<HTMLElement>) {
  for (const icon of iconsIn(event.currentTarget)) {
    icon.style.removeProperty('--dock');
  }
}

export function dockRoom(widget: Element | null) {
  const icon = widget?.querySelector<HTMLElement>('[data-dock]')?.parentElement;

  return icon ? GROWTH * icon.getBoundingClientRect().height : null;
}
