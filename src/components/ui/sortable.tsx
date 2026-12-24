import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Modifier,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useState, type ReactNode } from 'react';

import { zoomOf } from '@/utils/zoom-of';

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
  const ids = items.map(getId);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  return (
    <DndContext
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
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });

  const [element, setElement] = useState<HTMLElement | null>(null);

  const zoom = zoomOf(element);

  const shift = transform && { ...transform, x: transform.x / zoom, y: transform.y / zoom };

  const ref = (node: HTMLElement | null) => {
    setNodeRef(node);
    setElement(node);
  };

  return {
    item: {
      ref,
      style: {
        transform: CSS.Transform.toString(shift),
        transition,
        opacity: isDragging ? 0.5 : 1,
      },
    },
    handle: { ...attributes, ...listeners },
    dragging: isDragging,
  };
}
