import { cn } from 'cn';
import type { KeyboardEvent, PointerEvent } from 'react';

import { useT } from '@/lib/i18n';

import { edgesOf, type Rect } from '@/features/widgets/api/geometry/anchors';
import { anchorOf } from '@/features/widgets/api/items/read';
import { useShownAsButton } from '@/features/widgets/api/items/use-items';
import { WidgetMenu } from '@/features/widgets/components/menus/widget-menu';
import { WIDGETS } from '@/features/widgets/registry/registry';
import type { WidgetItem } from '@/features/widgets/settings';

export type Handle = { x: -1 | 0 | 1; y: -1 | 0 | 1 };

type Props = {
  item?: WidgetItem;
  name: string;
  rect: Rect;
  selected: boolean;
  dragging: boolean;
  empty: boolean;
  editing: boolean;
  onMoveStart: (event: PointerEvent<HTMLElement>) => void;
  onResizeStart: (event: PointerEvent<HTMLElement>, handle: Handle) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onSelect: () => void;
};

const SIDES = { start: [1], middle: [-1, 1], end: [-1] } as const;

function handlesFor(item: WidgetItem, resizableWidth: boolean): Handle[] {
  const { type } = item;

  if (type === 'group') {
    return [];
  }

  const [horizontal, vertical] = edgesOf(anchorOf(item));
  const columns = SIDES[horizontal];
  const rows = SIDES[vertical];

  return [
    ...columns.flatMap((x) => rows.map((y) => ({ x, y }))),
    ...(resizableWidth ? columns.map((x) => ({ x, y: 0 as const })) : []),
    ...(WIDGETS[type].resizableHeight ? rows.map((y) => ({ x: 0 as const, y })) : []),
  ];
}

const cursor = ({ x, y }: Handle) => {
  if (x === 0) {
    return 'cursor-ns-resize';
  }

  if (y === 0) {
    return 'cursor-ew-resize';
  }

  return x === y ? 'cursor-nwse-resize' : 'cursor-nesw-resize';
};

export function WidgetBox({
  item,
  name,
  rect,
  selected,
  dragging,
  empty,
  editing,
  onMoveStart,
  onResizeStart,
  onKeyDown,
  onSelect,
}: Props) {
  const t = useT();
  const marked = empty && !editing;
  const asButton = useShownAsButton(item);

  const resizableWidth =
    item !== undefined && WIDGETS[item.type].resizableWidth === true && !asButton;

  const button = (
    <button
      type="button"
      data-widget-box
      aria-label={name}
      aria-pressed={selected}
      onPointerDown={onMoveStart}
      onMouseDown={(event) => {
        if (event.button === 2) {
          event.preventDefault();
        }
      }}
      onKeyDown={onKeyDown}
      onFocus={(event) => {
        if (event.currentTarget.matches(':focus-visible')) {
          onSelect();
        }
      }}
      className={cn(
        'absolute -inset-1.5 touch-none rounded-[10px] border-[1.5px] bg-transparent p-0 transition-[border-color,box-shadow] duration-150',
        dragging ? 'cursor-grabbing' : 'cursor-grab',
        selected
          ? 'border-solid border-brand shadow-[0_0_0_1px_rgb(0_0_0/25%)]'
          : marked
            ? 'border-dashed border-white/70 hover:border-white'
            : 'border-solid border-transparent hover:border-white hover:shadow-[0_0_0_1px_rgb(0_0_0/25%)]',
      )}
    />
  );

  return (
    <div
      className={cn(
        'group absolute top-0 left-0',
        item?.type === 'group' ? 'z-1' : selected ? 'z-3' : 'z-2',
      )}
      style={{
        width: rect.width,
        height: rect.height,
        translate: `${rect.x}px ${rect.y}px`,
      }}
    >
      {item ? (
        <WidgetMenu id={item.id} onEdit={selected ? undefined : onSelect}>
          {button}
        </WidgetMenu>
      ) : (
        button
      )}

      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -left-1.5 rounded-[6px] bg-black/60 px-2 py-0.5 text-[12px] font-medium whitespace-nowrap text-white backdrop-blur-md transition-opacity duration-150',
          rect.y > 32 ? 'bottom-[calc(100%+10px)]' : 'top-[calc(100%+10px)]',
          selected ? 'opacity-0' : !marked && 'opacity-0 group-hover:opacity-100',
        )}
      >
        {name}
      </span>

      {item &&
        selected &&
        !dragging &&
        handlesFor(item, resizableWidth).map((handle) => (
          <button
            key={`${handle.x},${handle.y}`}
            type="button"
            tabIndex={-1}
            aria-label={t('widgets.editor.resize')}
            onPointerDown={(event) => onResizeStart(event, handle)}
            className={cn(
              'absolute size-3.5 -translate-1/2 touch-none border-2 border-solid border-brand bg-white p-0 before:absolute before:-inset-2 before:content-[""]',
              handle.x && handle.y ? 'rounded-full' : 'rounded-[4px]',
              cursor(handle),
            )}
            style={{
              left: `calc(${50 + handle.x * 50}% + ${handle.x * 6}px)`,
              top: `calc(${50 + handle.y * 50}% + ${handle.y * 6}px)`,
            }}
          />
        ))}
    </div>
  );
}
