import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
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
import { MdDelete, MdEdit, MdOutlineDragIndicator, MdWidgets } from 'react-icons/md';
import { cn } from 'cn';
import { useT } from '@/lib/i18n';
import { POSITION_KEYS } from '@/features/widgets/add-widget-modal';

export type CustomWidget = {
  key: string;
  id?: string;
  name: string;
  url: string;
  position?: string;
  renderAbove?: boolean;
};

type Actions = { onEdit: (widget: CustomWidget) => void; onRemove: (key: string) => void };

const action =
  'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] border border-solid border-black/15 dark:border-white/15 bg-black/5 dark:bg-white/5 px-4 py-2 text-[14px] whitespace-nowrap text-black dark:text-white transition-all duration-200 hover:border-black/25 dark:hover:border-white/25 hover:bg-black/10 dark:hover:bg-white/10 [&_svg]:shrink-0 [&_svg]:text-[16px]';

function Item({ widget, onEdit, onRemove }: { widget: CustomWidget } & Actions) {
  const t = useT();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: widget.key,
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
      className="group flex cursor-grab items-center gap-4 rounded-[12px] border border-solid border-black/8 dark:border-white/8 bg-black/3 dark:bg-white/3 px-5 py-4 transition-all duration-[10ms] select-none hover:border-black/12 dark:hover:border-white/12 hover:bg-black/6 dark:hover:bg-white/6 active:cursor-grabbing"
    >
      <div
        aria-hidden="true"
        className="flex cursor-grab items-center justify-center p-1 text-[24px] text-black/40 dark:text-white/40 opacity-30 transition-[opacity,color] duration-200 group-hover:text-black/70 dark:group-hover:text-white/70 group-hover:opacity-100 hover:text-black/90! dark:hover:text-white/90! active:cursor-grabbing"
      >
        <MdOutlineDragIndicator />
      </div>
      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-solid border-black/10 dark:border-white/10 bg-black/8 dark:bg-white/8 [&_svg]:size-7 [&_svg]:text-black/70 dark:[&_svg]:text-white/70">
        <MdWidgets />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 leading-[1.3]">
        <div className="truncate text-[16px] font-semibold text-black dark:text-white">
          {widget.name} {widget.id ? `(#${widget.id})` : ''}
        </div>
        <div className="truncate text-[13px] text-black/50 dark:text-white/50">{widget.url}</div>
        <div className="text-[11px] text-black/40 dark:text-white/40 italic">
          {t(
            `modals.main.settings.sections.advanced.custom_widget.positions.${POSITION_KEYS[widget.position as keyof typeof POSITION_KEYS] ?? 'top_right'}`,
          )}
          {widget.renderAbove ? ` • ${t('common.above_widgets')}` : ''}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          className={action}
          onClick={(event) => {
            event.stopPropagation();
            onEdit(widget);
          }}
          title={t('common.actions.edit')}
        >
          <MdEdit />
          <span>{t('common.actions.edit')}</span>
        </button>
        <button
          type="button"
          className={cn(
            action,
            'hover:border-[rgb(239_68_68/40%)] hover:bg-[rgb(239_68_68/15%)] hover:text-[#ef4444]',
          )}
          onClick={(event) => {
            event.stopPropagation();
            onRemove(widget.key);
          }}
          title={t('common.actions.remove')}
        >
          <MdDelete />
          <span>{t('common.actions.remove')}</span>
        </button>
      </div>
    </li>
  );
}

export function CustomWidgetList({
  widgets,
  onMove,
  ...actions
}: { widgets: CustomWidget[]; onMove: (event: DragEndEvent) => void } & Actions) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onMove}>
      <SortableContext
        items={widgets.map((widget) => widget.key)}
        strategy={verticalListSortingStrategy}
      >
        <ul className="m-0 flex w-full list-none flex-col gap-3 px-0 py-4">
          {widgets.map((widget) => (
            <Item key={widget.key} widget={widget} {...actions} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
