import {
  type Announcements,
  closestCenter,
  DndContext,
  KeyboardSensor,
  type Modifier,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { type ReactNode, useRef, useState } from 'react';

import { useT } from '@/lib/i18n';
import { zoomOf } from '@/utils/page/zoom-of';

const withinList: Modifier = ({ transform, draggingNodeRect: row, containerNodeRect: list }) => {
  if (!row || !list) {
    return { ...transform, x: 0 };
  }

  const y = Math.max(list.top - row.top, Math.min(list.bottom - row.bottom, transform.y));

  return { ...transform, x: 0, y };
};

type Id = string | number;
type Props<T> = {
  items: T[];
  getId: (item: T, index: number) => Id;
  onChange: (items: T[]) => void;
  onRelease?: () => void;
  children: ReactNode;
};

export function Sortable<T>({ items, getId, onChange, onRelease, children }: Props<T>) {
  const t = useT();

  const moved = useRef(false);

  const ids = items.map(getId);

  const place = (id: Id) => ({ position: ids.indexOf(id) + 1, total: ids.length });

  const announcements: Announcements = {
    onDragStart: ({ active }) => {
      moved.current = false;
      return t('common.sorting.picked_up', place(active.id));
    },
    onDragOver: ({ active, over }) => {
      moved.current ||= over !== null && over.id !== active.id;
      return over && moved.current ? t('common.sorting.moved', place(over.id)) : undefined;
    },
    onDragEnd: ({ active, over }) => t('common.sorting.dropped', place((over ?? active).id)),
    onDragCancel: () => t('common.sorting.cancelled'),
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  return (
    <DndContext
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: t('common.sorting.instructions') },
      }}
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[withinList]}
      onDragCancel={onRelease}
      onDragEnd={({ active, over }) => {
        onRelease?.();

        if (over && active.id !== over.id) {
          onChange(arrayMove(items, ids.indexOf(active.id), ids.indexOf(over.id)));
        }
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

export function useSortableItem(id: Id, disabled = false) {
  const t = useT();

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });

  const [element, setElement] = useState<HTMLElement | null>(null);

  const zoom = zoomOf(element);

  const shift =
    transform &&
    `translate3d(${Math.round(transform.x / zoom)}px, ${Math.round(transform.y / zoom)}px, 0) scaleX(${transform.scaleX}) scaleY(${transform.scaleY})`;

  const ref = (node: HTMLElement | null) => {
    setNodeRef(node);
    setElement(node);
  };

  return {
    item: {
      ref,
      style: {
        transform: shift ?? undefined,
        transition,
        opacity: isDragging ? 0.5 : 1,
      },
    },
    handle: {
      ...attributes,
      ...listeners,
      'aria-roledescription': t('common.sorting.item'),
      'data-dragging': isDragging || undefined,
    },
    dragging: isDragging,
  };
}
