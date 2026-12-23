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
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { MdOutlineDragIndicator } from 'react-icons/md';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { setSetting, useRawSetting, useSetting } from '@/lib/settings';
import EventBus from '@/lib/eventbus';
import { WidgetPreview } from '@/features/settings/sections/overview-preview';
import { mainTitleStyle, titleStyle } from '@/components/classes';

const sections = 'modals.main.settings.sections';

function Item({ id }: { id: string }) {
  const t = useT();
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      className="z-999! mb-2.5 flex w-[200px] cursor-move items-center justify-between rounded-[12px] bg-modal-secondary p-[15px] text-[1.325rem] text-glass-foreground! shadow-[0_0_0_1px_var(--glass-ring)] hover:bg-modal-active! [&_svg]:text-[1.3rem] [&_svg]:text-glass-muted"
    >
      {t(`${sections}.${id}.title`)}
      <MdOutlineDragIndicator />
    </li>
  );
}

export function Overview() {
  const t = useT();
  const order = useSetting('order') as string[];
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const enabled: Record<string, boolean> = {
    greeting: useRawSetting('greeting') === 'true',
    time: useRawSetting('time') === 'true',
    quicklinks: useRawSetting('quicklinksenabled') === 'true',
    quote: useRawSetting('quote') === 'true',
    date: useRawSetting('date') === 'true',
    message: useRawSetting('message') === 'true',
  };
  const visible = order.filter((id) => enabled[id]);

  const save = (next: string[]) => {
    setSetting('order', next);
    variables.stats.postEvent('setting', 'Widget order');
    EventBus.emit('refresh', 'widgets');
  };

  const move = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) {
      save(arrayMove(order, order.indexOf(active.id as string), order.indexOf(over.id as string)));
    }
  };

  return (
    <>
      <span className={mainTitleStyle}>{t(`${sections}.order.title`)}</span>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-[30px]">
        <div>
          <span className={titleStyle}>{t('modals.welcome.buttons.preview')}</span>
          <div className="mt-4 flex aspect-2/1 w-full items-center justify-center rounded-[12px] bg-modal-secondary shadow-[0_0_0_1px_var(--glass-ring)]">
            <div className="flex max-w-1/2 flex-col items-center">
              {visible.map((id) => (
                <div key={id} className="flex flex-col items-center">
                  <WidgetPreview id={id} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div>
          <span className={titleStyle}>{t(`${sections}.order.title`)}</span>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={move}>
            <SortableContext items={order} strategy={verticalListSortingStrategy}>
              <ul>
                {visible.map((id) => (
                  <Item key={id} id={id} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </div>
      </div>
    </>
  );
}

export default Overview;
