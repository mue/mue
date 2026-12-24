import { cn } from 'cn';
import { ChevronDownIcon, ListChecksIcon, ListXIcon, PlusIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { GlassAction } from '@/components/ui/glass-action';
import { Sortable } from '@/components/ui/sortable';
import { useListMotion } from '@/hooks/use-list-motion';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions } from '@/lib/settings';
import { prefersLessMotion } from '@/utils/less-motion';

import { ActiveRow, CompletedRow } from '@/features/todo/todo-row';
import { useTodo, type Todo as Item } from '@/features/todo/use-todo';
import { ButtonPopup, PopupPin, useInPopup } from '@/features/widgets/components/button-popup';
import { WidgetCard } from '@/features/widgets/components/widget-card';

function TodoCard() {
  const t = useT();
  const zoom = useSetting('todo.zoom');
  const inPopup = useInPopup();
  const collapsed = useSetting('todo.hideCompleted');
  const { setSetting } = useSettingActions();
  const { active, completed, change, toggle, add, remove, reorder, clearCompleted } = useTodo();

  const [draft, setDraft] = useState('');

  const empty = active.length + completed.length === 0;
  const remaining = active.filter(({ done }) => !done).length;
  const shown = collapsed ? [] : completed;
  const addLabel = t('todo.widget.add');

  const order = [...active, '|', ...shown, completed.length > 0]
    .map((row) => (typeof row === 'object' ? row.id : row))
    .join();

  const { list, release } = useListMotion(order);

  const submit = (event: FormEvent) => {
    event.preventDefault();

    const value = draft.trim();

    if (!value) {
      return;
    }

    const id = add(value);

    setDraft('');

    requestAnimationFrame(() => {
      list.current?.querySelector(`[data-row="${id}"]`)?.scrollIntoView({
        block: 'nearest',
        behavior: prefersLessMotion() ? 'auto' : 'smooth',
      });
    });
  };

  const rowProps = (item: Item) => ({
    todo: item,
    onToggle: () => toggle(item),
    onEdit: (value: string) => change(item.id, { value }),
    onRemove: () => remove(item.id),
  });

  return (
    <WidgetCard
      type="todo"
      zoom={inPopup ? 100 : zoom}
      actions={inPopup && <PopupPin />}
      className="notesContainer todoContainer"
      subtitle={empty ? undefined : t('todo.widget.remaining', { count: remaining })}
    >
      <div className="max-h-[45vh] overflow-x-hidden overflow-y-auto px-2 pb-2">
        <div ref={list} className="relative">
          {empty && (
            <p
              data-row="empty"
              className="m-0 px-2 pt-3 pb-5 text-center text-[14px] text-glass-muted select-none"
            >
              {t('todo.widget.empty')}
            </p>
          )}

          <Sortable items={active} getId={({ id }) => id} onChange={reorder} onRelease={release}>
            {active.map((item) => (
              <ActiveRow key={item.id} {...rowProps(item)} />
            ))}
          </Sortable>

          {completed.length > 0 && (
            <div data-row="completed" className="group/completed flex items-center pt-1">
              <button
                type="button"
                aria-expanded={!collapsed}
                onClick={() => setSetting('todo.hideCompleted', !collapsed)}
                className="flex h-8 flex-1 cursor-pointer items-center gap-1.5 rounded-(--radius-control) border-0 bg-transparent px-2 text-start text-[13px] font-medium text-glass-muted transition-colors duration-150 [font-family:inherit] hover:text-glass-foreground focus-visible:ring-2 focus-visible:ring-glass-foreground"
              >
                <ChevronDownIcon
                  className={cn(
                    'mx-0.5 text-[14px] transition-transform duration-200 ease-out-expo motion-reduce:transition-none',
                    collapsed && '-rotate-90 rtl:rotate-90',
                  )}
                />
                {t('todo.widget.completed')}
                <span className="tabular-nums opacity-70">{completed.length}</span>
              </button>

              <GlassAction
                label={t('todo.widget.clear_completed')}
                onClick={clearCompleted}
                className="opacity-0 transition-[color,background-color,opacity] group-focus-within/completed:opacity-100 group-hover/completed:opacity-100 pointer-coarse:opacity-100"
              >
                <ListXIcon />
              </GlassAction>
            </div>
          )}

          {shown.map((item) => (
            <CompletedRow key={item.id} {...rowProps(item)} />
          ))}
        </div>
      </div>

      <form
        className="flex items-center border-0 border-t border-solid border-glass-foreground/12 py-1.5 ps-4 pe-2"
        onSubmit={submit}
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

export function Todo() {
  const { setSetting } = useSettingActions();

  const show = useSetting('todo.show');
  const zoom = useSetting('todo.zoom');
  const pinned = useSetting('todo.keepOpen');
  const hidden = useSetting('todo.hover');

  if (show === 'page') {
    return <TodoCard />;
  }

  return (
    <ButtonPopup
      type="todo"
      icon={ListChecksIcon}
      zoom={zoom}
      hidden={hidden}
      pinned={pinned}
      onPin={(next) => setSetting('todo.keepOpen', next)}
      focusOn="form input"
      typing
    >
      <TodoCard />
    </ButtonPopup>
  );
}
