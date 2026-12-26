import { ListChecksIcon, ListXIcon, PlusIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { GlassAction } from '@/components/ui/glass-action';
import { Sortable } from '@/components/ui/sortable';
import { useListMotion } from '@/hooks/use-list-motion';
import { useT } from '@/lib/i18n';
import { useSetting, useSettingActions, useWidgetSize, useZoom } from '@/lib/settings';
import { prefersLessMotion } from '@/utils/page/less-motion';

import { ActiveRow, CompletedRow } from '@/features/todo/todo-row';
import { useTodo, type Todo as Item } from '@/features/todo/use-todo';
import { WidgetCard } from '@/features/widgets/components/card/widget-card';
import {
  ButtonPopup,
  PopupPin,
  useInPopup,
} from '@/features/widgets/components/popup/button-popup';

function TodoCard() {
  const t = useT();
  const zoom = useZoom('todo.zoom');
  const size = useWidgetSize();
  const inPopup = useInPopup();
  const hidden = useSetting('todo.hideCompleted');
  const { active, completed, change, toggle, add, remove, reorder, clearCompleted } = useTodo();

  const [draft, setDraft] = useState('');

  const empty = active.length + completed.length === 0;
  const remaining = active.filter(({ done }) => !done).length;
  const shown = hidden ? [] : completed;
  const addLabel = t('todo.widget.add');

  const order = [...active, '|', ...shown]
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

  const rows = [...active, ...shown];

  const rowProps = (item: Item) => ({
    todo: item,
    number: rows.indexOf(item) + 1,
    total: rows.length,
    onToggle: () => toggle(item),
    onEdit: (value: string) => change(item.id, { value }),
    onRemove: () => remove(item.id),
  });

  return (
    <WidgetCard
      type="todo"
      zoom={inPopup ? size : zoom}
      actions={
        (completed.length > 0 || inPopup) && (
          <>
            {completed.length > 0 && (
              <GlassAction label={t('todo.widget.clear_completed')} onClick={clearCompleted}>
                <ListXIcon />
              </GlassAction>
            )}

            {inPopup && <PopupPin />}
          </>
        )
      }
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
