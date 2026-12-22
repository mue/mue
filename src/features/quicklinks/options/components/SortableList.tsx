import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ComponentType, MouseEvent } from 'react';
import { MdDelete, MdEdit, MdOutlineDragIndicator } from 'react-icons/md';
import { cn } from 'cn';
import { SmartIcon as LegacySmartIcon } from 'components/Elements/SmartIcon';
import { useT } from 'contexts';

export type Link = {
  key: string;
  name: string;
  url: string;
  icon?: string;
  [field: string]: unknown;
};

const SmartIcon = LegacySmartIcon as unknown as ComponentType<{ item: Link; size: number }>;

const action =
  'flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-solid border-black/15 bg-black/5 px-4 py-2 text-[14px] whitespace-nowrap text-black transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white [&_svg]:shrink-0 [&_svg]:text-[16px]';

type ItemProps = {
  link: Link;
  enabled: boolean;
  onEdit: (link: Link) => void;
  onDelete: (key: string, event: MouseEvent) => void;
};

function SortableItem({ link, enabled, onEdit, onDelete }: ItemProps) {
  const t = useT();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: link.key,
    disabled: !enabled,
  });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
      {...attributes}
      {...listeners}
      role={undefined}
      className={cn(
        'group flex cursor-grab items-center gap-4 rounded-[12px] border border-solid border-black/8 bg-black/3 px-5 py-4 transition-all duration-[10ms] select-none hover:border-black/12 hover:bg-black/6 active:cursor-grabbing dark:border-white/8 dark:bg-white/3 dark:hover:border-white/12 dark:hover:bg-white/6',
        !enabled && 'cursor-default',
      )}
    >
      <div
        aria-hidden="true"
        className="flex size-5 cursor-grab items-center justify-center p-1 text-[24px] text-black/40 opacity-30 transition-[opacity,color] duration-200 group-hover:text-black/70 group-hover:opacity-100 active:cursor-grabbing dark:text-white/40 dark:group-hover:text-white/70 [&_svg]:size-4"
      >
        <MdOutlineDragIndicator />
      </div>
      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-solid border-black/10 bg-black/8 dark:border-white/10 dark:bg-white/8 [&_img]:pointer-events-none [&_img]:size-8 [&_img]:object-contain [&_img]:select-none">
        <SmartIcon item={link} size={32} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="truncate text-[16px] leading-[1.3] font-semibold text-black dark:text-white">
          {link.name}
        </div>
        <div className="truncate text-[13px] leading-[1.3] text-black/50 dark:text-white/50">
          {link.url}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={(event) => {
            if (!enabled) return;
            event.stopPropagation();
            onEdit(link);
          }}
          title={t('common.actions.edit')}
          disabled={!enabled}
          aria-disabled={!enabled}
          className={cn(
            action,
            'hover:border-black/25 hover:bg-black/10 dark:hover:border-white/25 dark:hover:bg-white/10',
          )}
        >
          <MdEdit />
          <span>{t('common.actions.edit')}</span>
        </button>
        <button
          type="button"
          onClick={(event) => {
            if (!enabled) return;
            event.stopPropagation();
            onDelete(link.key, event);
          }}
          title={t('common.actions.remove')}
          disabled={!enabled}
          aria-disabled={!enabled}
          className={cn(
            action,
            'hover:border-[rgb(239_68_68/40%)] hover:bg-[rgb(239_68_68/15%)] hover:text-[#ef4444] dark:hover:border-[rgb(239_68_68/40%)] dark:hover:bg-[rgb(239_68_68/15%)] dark:hover:text-[#ef4444]',
          )}
        >
          <MdDelete />
          <span>{t('common.actions.remove')}</span>
        </button>
      </div>
    </li>
  );
}

type ListProps = {
  links: Link[];
  enabled: boolean;
  onDragEnd: (event: DragEndEvent) => void;
  onEdit: (link: Link) => void;
  onDelete: (key: string, event: MouseEvent) => void;
};

export function SortableList({ links, enabled, onDragEnd, onEdit, onDelete }: ListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={links.map((link) => link.key)} strategy={verticalListSortingStrategy}>
        <ul className="m-0 flex w-full list-none flex-col gap-3 px-0 py-4">
          {links.map((link) => (
            <SortableItem
              key={link.key}
              link={link}
              enabled={enabled}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
