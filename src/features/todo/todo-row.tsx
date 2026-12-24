import { cn } from 'cn';
import { GripVerticalIcon, Trash2Icon } from 'lucide-react';
import type { ComponentProps, KeyboardEvent } from 'react';

import { GlassAction } from '@/components/ui/glass-action';
import { GrowingTextarea } from '@/components/ui/growing-textarea';
import { Hint } from '@/components/ui/hint';
import { useSortableItem } from '@/components/ui/sortable';
import { useT } from '@/lib/i18n';

import type { Todo } from '@/features/todo/use-todo';

const rowAction =
  'opacity-0 transition-[color,background-color,opacity] group-focus-within/todo:opacity-100 group-hover/todo:opacity-100 pointer-coarse:opacity-100';

type RowProps = {
  todo: Todo;
  number: number;
  total: number;
  onToggle: () => void;
  onEdit: (value: string) => void;
  onRemove: () => void;
};

function Checkbox({
  checked,
  label,
  onClick,
}: Record<'label', string> & {
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className="group/check grid size-8 shrink-0 cursor-pointer place-items-center rounded-(--radius-control) border-0 bg-transparent p-0 focus-visible:ring-2 focus-visible:ring-glass-foreground"
      onClick={onClick}
    >
      <span
        className={cn(
          'grid size-[18px] place-items-center rounded-[6px] text-primary-foreground ring-[1.5px] transition-[background-color,box-shadow,scale] duration-200 ease-out-expo ring-inset group-active/check:scale-85 motion-reduce:transition-none',
          checked
            ? 'bg-primary ring-primary'
            : 'ring-glass-muted group-hover/check:ring-glass-foreground',
        )}
      >
        <svg viewBox="0 0 12 12" fill="none" aria-hidden className="size-3">
          <path
            d="M2.5 6.5 5 9l4.5-5.5"
            pathLength={1}
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={cn(
              'transition-[stroke-dashoffset,opacity] duration-200 ease-out [stroke-dasharray:1] motion-reduce:transition-none',
              checked ? '[stroke-dashoffset:0]' : 'opacity-0 [stroke-dashoffset:1]',
            )}
          />
        </svg>
      </span>
    </button>
  );
}

function TodoRow({
  todo,
  number,
  total,
  onToggle,
  onEdit,
  onRemove,
  className,
  children,
  ...props
}: RowProps & ComponentProps<'div'>) {
  const t = useT();

  const finish = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.blur();
    }
  };

  return (
    <div
      data-row={todo.id}
      className={cn(
        'group/todo flex items-start rounded-(--radius-control) ps-2 focus-within:bg-glass-foreground/5 hover:bg-glass-foreground/5',
        className,
      )}
      {...props}
    >
      <Checkbox
        checked={todo.done}
        label={todo.value || t('todo.widget.done')}
        onClick={onToggle}
      />

      <GrowingTextarea
        aria-label={t('todo.widget.item', { number, total })}
        className={cn(
          'min-w-0 flex-1 resize-none [unicode-bidi:plaintext] border-0 bg-transparent px-1 py-1.5 text-[14px] leading-5 line-through transition-[color,text-decoration-color] duration-300 ease-out motion-reduce:transition-none',
          todo.done
            ? 'text-glass-muted decoration-glass-muted'
            : 'text-glass-foreground decoration-transparent',
        )}
        value={todo.value}
        onChange={(event) => onEdit(event.target.value)}
        onKeyDown={finish}
        readOnly={todo.done}
        minRows={1}
      />

      <GlassAction
        label={t('common.actions.remove')}
        aria-label={t('todo.widget.remove_item', { item: todo.value })}
        className={rowAction}
        onClick={onRemove}
      >
        <Trash2Icon />
      </GlassAction>

      {children}
    </div>
  );
}

export function ActiveRow(props: RowProps) {
  const t = useT();
  const { item, handle, dragging } = useSortableItem(props.todo.id);

  return (
    <TodoRow
      {...props}
      {...item}
      style={{ ...item.style, opacity: 1 }}
      className={cn(
        'transition-[background-color,box-shadow] duration-200',
        dragging &&
          'relative z-1 bg-glass shadow-[0_6px_20px_rgb(0_0_0/35%)] backdrop-blur-sm hover:bg-glass',
      )}
    >
      <Hint label={t('todo.widget.reorder')}>
        <button
          type="button"
          {...handle}
          aria-label={t('todo.widget.reorder_item', { item: props.todo.value })}
          data-part="item"
          className={cn(
            'todo-drag-handle grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-(--radius-control) border-0 bg-transparent p-0 text-[16px] text-glass-muted focus-visible:ring-2 focus-visible:ring-glass-foreground active:cursor-grabbing',
            rowAction,
          )}
        >
          <GripVerticalIcon />
        </button>
      </Hint>
    </TodoRow>
  );
}

export const CompletedRow = (props: RowProps) => <TodoRow {...props} />;
