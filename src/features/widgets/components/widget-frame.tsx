import { cn } from 'cn';
import { useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';

import { useSetting, WidgetScope } from '@/lib/settings';

import { NotesMenu } from '@/features/notes/notes-menu';
import { QuoteMenu } from '@/features/quote/components/quote-menu';
import { RefreshMenu } from '@/features/refresh/refresh-menu';
import { SearchMenu } from '@/features/search/search-menu';
import { TodoMenu } from '@/features/todo/todo-menu';
import { keepsBrowserMenu } from '@/features/widgets/api/browser-menu';
import { besideButtons, clearOfEdges, placementStyle } from '@/features/widgets/api/geometry';
import {
  columnOf,
  isButton,
  isSide,
  usePinnedButtons,
  useShownAsButton,
} from '@/features/widgets/api/items';
import { CardMenu } from '@/features/widgets/components/card-menu';
import { dragOffset } from '@/features/widgets/components/drag-offset';
import { WidgetMenu } from '@/features/widgets/components/widget-menu';
import { editorPath } from '@/features/widgets/editor/route';
import type { WidgetItem, WidgetType } from '@/features/widgets/settings';

const MENUS: Partial<Record<WidgetType, ReactNode>> = {
  countdown: <CardMenu />,
  news: <CardMenu />,
  notes: <NotesMenu />,
  pomodoro: <CardMenu />,
  quote: <QuoteMenu />,
  refresh: <RefreshMenu />,
  search: <SearchMenu />,
  time: <CardMenu />,
  todo: <TodoMenu />,
};

const HAS_OWN_CLICK =
  'a, button, input, textarea, select, label, [role="button"], [contenteditable]';

const seen = new Set<string>();

type Props = { item: WidgetItem; editing: boolean; children: ReactNode };

export function WidgetFrame({ item, editing, children }: Props) {
  const { id, type, position, height, settings } = item;
  const photo = useSetting('widgets.controls.photo');
  const buttons = usePinnedButtons();
  const linksButton = useShownAsButton(item);
  const asButton = isButton(type) || linksButton;
  const width = linksButton ? null : item.width;

  const [moved] = useState(() => seen.has(id));

  const grouped = !position && !isSide(columnOf(item));
  const layer = type !== 'embed' ? 'z-1' : settings?.renderAbove ? 'z-2' : 'z-0';

  const edit = () => navigate(editorPath(id));

  const editOnDoubleClick = (event: MouseEvent<HTMLElement>) => {
    const { target, currentTarget } = event;

    if (!(target instanceof Element) || !currentTarget.contains(target)) {
      return;
    }

    event.stopPropagation();

    if (!target.closest(HAS_OWN_CLICK)) {
      getSelection()?.removeAllRanges();
      edit();
    }
  };

  useEffect(() => {
    seen.add(id);
  }, [id]);

  return (
    <WidgetScope value={id}>
      <WidgetMenu id={id} onEdit={edit} actions={MENUS[type]}>
        <div
          data-widget={id}
          data-sized={width === null ? undefined : true}
          className={cn(
            'pointer-events-auto flex flex-col',
            grouped
              ? 'max-w-[calc(var(--group-room,100vw)-72px)] min-w-min'
              : type !== 'group' && 'max-w-full',
            dragOffset,
            layer,
            type === 'maximise' && 'visible',
            moved &&
              '[&_.animate-in]:[animation-duration:0s]! [&_.page-fade]:[animation-duration:0s]!',
            width === null ? 'items-center' : 'items-stretch',
            position && 'absolute',
            position && '[--control-room:0px] max-sm:[--control-room:var(--room)]',
            position && type === 'search' && 'max-sm:max-w-(--beside,100%)',
            position && width === null && 'w-max',
            editing ? 'empty:h-12 empty:w-40' : 'empty:hidden',
          )}
          onDoubleClick={editOnDoubleClick}
          onContextMenuCapture={(event) => {
            if (keepsBrowserMenu(event.target)) {
              event.stopPropagation();
            }
          }}
          style={
            {
              ...(position && placementStyle(position)),
              ...(position && !asButton && clearOfEdges(position, photo, buttons)),
              ...(position && type === 'search' && besideButtons(position, photo, buttons)),
              ...(width !== null && { width }),
              ...(height !== null && { height }),
            } as CSSProperties
          }
        >
          {children}
        </div>
      </WidgetMenu>
    </WidgetScope>
  );
}
