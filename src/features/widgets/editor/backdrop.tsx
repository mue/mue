import { useRef, type PointerEvent } from 'react';

import { useT } from '@/lib/i18n';

import { PageMenu } from '@/features/widgets/components/menus/page-menu';
import { DRAG_THRESHOLD } from '@/features/widgets/editor/moving/track-pointer';

type Props = { onAdd: (id: string) => void; onClose: () => void };

export function Backdrop({ onAdd, onClose }: Props) {
  const t = useT();
  const pressed = useRef<{ x: number; y: number } | null>(null);

  const press = ({ clientX, clientY }: PointerEvent) => {
    const menuOpen = document.querySelector('[role="menu"]') !== null;

    pressed.current = menuOpen ? null : { x: clientX, y: clientY };
  };

  return (
    <PageMenu onAdd={onAdd}>
      <button
        type="button"
        tabIndex={-1}
        aria-label={t('common.actions.close')}
        onPointerDown={press}
        onClick={({ clientX, clientY }) => {
          const start = pressed.current;

          if (start && Math.hypot(clientX - start.x, clientY - start.y) < DRAG_THRESHOLD) {
            onClose();
          }
        }}
        className="absolute inset-0 cursor-default border-0 bg-transparent p-0"
      />
    </PageMenu>
  );
}
