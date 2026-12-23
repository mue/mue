import type { ReactNode } from 'react';
import {
  MdCheck,
  MdChecklist,
  MdDelete,
  MdOutlineDragIndicator,
  MdPlaylistAdd,
  MdPlaylistRemove,
  MdPushPin,
} from 'react-icons/md';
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
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from 'cn';
import { Textarea } from '@/components/settings/controls/textarea';
import variables from '@/config/variables';
import { useT } from '@/lib/i18n/translation-context';
import { setSetting, useSetting } from '@/lib/settings';
import { Hint } from '@/components/ui/hint';
import { NavbarPopup, PopupTitle, popupButton } from '@/features/navbar/components/navbar-popup';
import { emptyNewMessage } from '@/components/classes';

type SortableHandle = ReturnType<typeof useSortable>;

function SortableItem({
  id,
  children,
}: {
  id: number;
  children: (handle: Pick<SortableHandle, 'attributes' | 'listeners'>) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      {children({ attributes, listeners })}
    </div>
  );
}

const rowIcon =
  'grid cursor-pointer place-items-center p-2.5 text-glass-foreground! hover:rounded-[12px] hover:bg-modal';

export function Todo() {
  const t = useT();
  const todo = useSetting('todo');
  const pinned = useSetting('todoPinned');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const update = (next: typeof todo) => setSetting('todo', next);

  const pin = () => {
    variables.stats.postEvent('feature', 'Todo pin');
    setSetting('todoPinned', !pinned);
  };

  const move = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) update(arrayMove(todo, Number(active.id), Number(over.id)));
  };

  return (
    <NavbarPopup icon={MdChecklist} label={t('widgets.navbar.todo.title')} pinned={pinned}>
      <div className="flex w-[223px] flex-col gap-[15px]">
        <PopupTitle icon={MdChecklist}>{t('widgets.navbar.todo.title')}</PopupTitle>
        <div className="flex gap-2.5">
          <Hint label={t('widgets.navbar.todo.pin')}>
            <button className={popupButton} onClick={pin}>
              <MdPushPin />
            </button>
          </Hint>
          <Hint label={t('widgets.navbar.todo.add')}>
            <button
              className={popupButton}
              onClick={() => update([...todo, { value: '', done: false }])}
            >
              <MdPlaylistAdd />
            </button>
          </Hint>
        </div>
        <div className="flex max-h-[65vh] flex-col gap-[15px] overflow-x-hidden overflow-y-visible">
          {todo.length === 0 ? (
            <div className="grid h-[200px] place-items-center">
              <div className={emptyNewMessage}>
                <MdPlaylistRemove />
                <span className="title">{t('widgets.navbar.todo.no_todos')}</span>
                <span className="subtitle">
                  {t('modals.main.settings.sections.message.add_some')}
                </span>
              </div>
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={move}>
              <SortableContext
                items={todo.map((_, index) => index)}
                strategy={verticalListSortingStrategy}
              >
                <div>
                  {todo.map((item, index) => (
                    <SortableItem key={index} id={index}>
                      {({ attributes, listeners }) => (
                        <div
                          className={cn(
                            'glass-button mx-[5px] my-[15px] flex! flex-row items-center p-px! text-[16px]! text-glass-foreground!',
                            item.done && 'line-through',
                          )}
                        >
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={item.done}
                            aria-label={t('widgets.navbar.todo.done')}
                            className={cn(
                              'mx-2 grid size-5 shrink-0 cursor-pointer place-items-center rounded-[6px] border-2 border-solid border-current bg-transparent p-0 text-inherit opacity-70 transition-opacity hover:opacity-100',
                              item.done && 'opacity-100',
                            )}
                            onClick={() =>
                              update(
                                todo.map((row, i) =>
                                  i === index ? { ...row, done: !row.done } : row,
                                ),
                              )
                            }
                          >
                            {item.done && <MdCheck className="text-[14px]" />}
                          </button>
                          <Textarea
                            className={cn(
                              'w-[120px]! text-glass-foreground!',
                              item.done && 'cursor-not-allowed',
                            )}
                            placeholder={t('widgets.navbar.notes.placeholder')}
                            value={item.value}
                            onChange={(event) =>
                              update(
                                todo.map((row, i) =>
                                  i === index ? { ...row, value: event.target.value } : row,
                                ),
                              )
                            }
                            readOnly={item.done}
                            minRows={1}
                          />
                          <Hint label={t('modals.main.marketplace.product.buttons.remove')}>
                            <span>
                              <MdDelete
                                className={rowIcon}
                                onClick={() => update(todo.filter((_, i) => i !== index))}
                              />
                            </span>
                          </Hint>
                          <div className="todo-drag-handle" {...attributes} {...listeners}>
                            <MdOutlineDragIndicator className={rowIcon} />
                          </div>
                        </div>
                      )}
                    </SortableItem>
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      </div>
    </NavbarPopup>
  );
}
