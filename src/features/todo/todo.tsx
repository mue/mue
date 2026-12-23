import { cn } from 'cn';
import { CheckIcon, GripVerticalIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';

import { GlassAction } from '@/components/ui/glass-action';
import { GrowingTextarea } from '@/components/ui/growing-textarea';
import { Sortable, useSortableItem } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';

import type { TodoItem } from '@/features/todo/settings';
import { WidgetCard } from '@/features/widgets/components/widget-card';

const rowAction =
  'opacity-0 transition-[color,background-color,opacity] group-focus-within/todo:opacity-100 group-hover/todo:opacity-100 pointer-coarse:opacity-100';

type RowProps = {
  id: number;
  todo: TodoItem;
  onChange: (change: Partial<TodoItem>) => void;
  onRemove: () => void;
};

function TodoRow({ id, todo, onChange, onRemove }: RowProps) {
  const t = useT();
  const { item, handle } = useSortableItem(id);

  return (
    <div
      {...item}
      className="group/todo flex items-start rounded-(--radius-control) ps-2 focus-within:bg-glass-foreground/5 hover:bg-glass-foreground/5"
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={todo.done}
        aria-label={todo.value || t('todo.widget.done')}
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-(--radius-control) border-0 bg-transparent p-0 focus-visible:ring-2 focus-visible:ring-glass-foreground"
        onClick={() => onChange({ done: !todo.done })}
      >
        <span
          className={cn(
            'grid size-[18px] place-items-center rounded-[6px] text-[12px] transition-colors duration-150',
            todo.done
              ? 'bg-primary text-primary-foreground'
              : 'ring-[1.5px] ring-glass-muted ring-inset',
          )}
        >
          {todo.done && <CheckIcon strokeWidth={3} />}
        </span>
      </button>

      <GrowingTextarea
        aria-label={t('todo.settings.title')}
        className={cn(
          'min-w-0 flex-1 resize-none border-0 bg-transparent px-1 py-1.5 text-[14px] leading-5 text-glass-foreground',
          todo.done && 'text-glass-muted line-through',
        )}
        value={todo.value}
        onChange={(event) => onChange({ value: event.target.value })}
        readOnly={todo.done}
        minRows={1}
      />

      <GlassAction label={t('common.actions.remove')} className={rowAction} onClick={onRemove}>
        <Trash2Icon />
      </GlassAction>

      <button
        type="button"
        {...handle}
        aria-label={t('todo.widget.reorder')}
        className={cn(
          'todo-drag-handle grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-(--radius-control) border-0 bg-transparent p-0 text-[16px] text-glass-muted focus-visible:ring-2 focus-visible:ring-glass-foreground',
          rowAction,
        )}
      >
        <GripVerticalIcon />
      </button>
    </div>
  );
}

export function Todo() {
  const t = useT();
  const todo = useSetting('todo.items');
  const name = useSetting('todo.name');
  const zoom = useSetting('todo.zoom');
  const { setSetting } = useSettingActions();

  const [draft, setDraft] = useState('');
  const list = useRef<HTMLDivElement>(null);

  const remaining = todo.filter((item) => !item.done).length;
  const addLabel = t('todo.widget.add');

  const update = (next: TodoItem[]) => setSetting('todo.items', next);

  const change = (index: number, value: Partial<TodoItem>) => {
    update(todo.map((item, i) => (i === index ? { ...item, ...value } : item)));
  };

  const add = (event: FormEvent) => {
    event.preventDefault();

    const value = draft.trim();

    if (!value) {
      return;
    }

    update([...todo, { value, done: false }]);
    setDraft('');

    requestAnimationFrame(() => list.current?.scrollTo({ top: list.current.scrollHeight }));
  };

  return (
    <WidgetCard
      title={name || t('todo.settings.title')}
      zoom={zoom}
      className="notesContainer todoContainer"
      subtitle={todo.length > 0 ? t('todo.widget.remaining', { count: remaining }) : undefined}
    >
      {todo.length === 0 ? (
        <p className="m-0 px-4 py-6 text-center text-[14px] text-glass-muted select-none">
          {t('todo.widget.empty')}
        </p>
      ) : (
        <div ref={list} className="max-h-[45vh] overflow-x-hidden overflow-y-auto px-2 pb-2">
          <Sortable items={todo} getId={(_, index) => index} onChange={update}>
            {todo.map((item, index) => (
              <TodoRow
                key={index}
                id={index}
                todo={item}
                onChange={(value) => change(index, value)}
                onRemove={() => update(todo.filter((_, i) => i !== index))}
              />
            ))}
          </Sortable>
        </div>
      )}

      <form
        className="flex items-center border-0 border-t border-solid border-glass-foreground/12 py-1.5 ps-4 pe-2"
        onSubmit={add}
      >
        <input
          type="text"
          aria-label={addLabel}
          className="h-8 min-w-0 flex-1 border-0 bg-transparent p-0 text-[14px] text-glass-foreground placeholder:text-glass-muted"
          placeholder={addLabel}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />

        <GlassAction type="submit" label={t('common.actions.add')} disabled={!draft.trim()}>
          <PlusIcon />
        </GlassAction>
      </form>
    </WidgetCard>
  );
}
