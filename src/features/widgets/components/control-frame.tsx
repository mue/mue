import { cn } from 'cn';
import type { CSSProperties, ReactNode } from 'react';

import { useSetting } from '@/lib/settings';

import { placementStyle } from '@/features/widgets/api/geometry';
import { dragOffset } from '@/features/widgets/components/drag-offset';
import type { ControlId } from '@/features/widgets/settings';

const trackWidth = (id: ControlId) => (element: HTMLElement | null) => {
  if (!element) {
    return;
  }

  const root = document.documentElement;

  const observer = new ResizeObserver(() => {
    root.style.setProperty(`--${id}-width`, `${element.offsetWidth}px`);
  });

  observer.observe(element);

  return () => {
    observer.disconnect();
    root.style.removeProperty(`--${id}-width`);
  };
};

const trackers = { navbar: trackWidth('navbar'), photo: null };

type Props = { id: ControlId; className?: string; open?: boolean; children: ReactNode };

export function ControlFrame({ id, className, open, children }: Props) {
  const position = useSetting(`widgets.controls.${id}`);

  return (
    <div
      ref={trackers[id]}
      data-control={id}
      data-open={open}
      className={cn('absolute w-max', dragOffset, className)}
      style={placementStyle(position) as CSSProperties}
    >
      {children}
    </div>
  );
}

export const revealArea = 'group before:absolute before:-inset-x-24 before:-inset-y-4 before:-z-1';

export const revealed =
  'invisible opacity-0 transition-[visibility,opacity] duration-200 ease-linear group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100';
