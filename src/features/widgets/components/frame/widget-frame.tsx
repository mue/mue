import { cn } from 'cn';
import { useEffect, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { navigate } from 'wouter/use-hash-location';
import { useStore } from 'zustand';

import { useSetting, WidgetScope } from '@/lib/settings';
import { uiStore } from '@/lib/ui';

import { keepsBrowserMenu } from '@/features/widgets/api/browser-menu';
import { placementStyle } from '@/features/widgets/api/geometry/anchors';
import { besideButtons, clearOfEdges } from '@/features/widgets/api/geometry/buttons';
import { columnOf, isSide } from '@/features/widgets/api/items/read';
import { usePinnedButtons, useShownAsButton } from '@/features/widgets/api/items/use-items';
import { dragOffset } from '@/features/widgets/components/frame/drag-offset';
import { stackOrder, staysPinned } from '@/features/widgets/components/frame/stack';
import { useWidgetLook } from '@/features/widgets/components/frame/use-widget-look';
import { WidgetBoundary } from '@/features/widgets/components/frame/widget-boundary';
import { WidgetMenu } from '@/features/widgets/components/menus/widget-menu';
import { editorPath } from '@/features/widgets/editor/route';
import { isButton } from '@/features/widgets/registry/registry';
import { VIEWS } from '@/features/widgets/registry/views';
import type { WidgetItem } from '@/features/widgets/settings';

const HAS_OWN_CLICK =
  'a, button, input, textarea, select, label, [role="button"]:not([aria-haspopup="menu"]), [contenteditable]';

const seen = new Set<string>();

type Props = { item: WidgetItem; editing: boolean; stacked: boolean; children: ReactNode };

export function WidgetFrame({ item, editing, stacked, children }: Props) {
  const { id, type, height, settings } = item;
  const photo = useSetting('widgets.controls.photo');
  const buttons = usePinnedButtons();
  const popupButton = useShownAsButton(item);
  const legacy = useSetting('app.widgetStyle') === 'legacy';
  const asButton = isButton(type) || popupButton;
  const width = popupButton ? null : item.width;
  const inStack = stacked && !staysPinned(item, asButton);
  const position = inStack ? null : item.position;
  const look = useWidgetLook(item);

  const maximisedBy = useStore(uiStore, (state) => state.maximisedBy);

  const staysShown = type === 'maximise' && (maximisedBy ?? id) === id;

  const [moved] = useState(() => seen.has(id));

  const grouped = !item.position && !isSide(columnOf(item));
  const embedLayer = settings?.renderAbove ? 'z-2' : 'z-0';
  const layer = type === 'settingsButton' ? 'z-11' : type === 'embed' ? embedLayer : 'z-1';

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
      <WidgetMenu id={id} onEdit={edit} actions={VIEWS[type].menu}>
        <div
          data-widget={id}
          data-widget-type={type}
          data-stays={staysShown || undefined}
          data-sized={width === null ? undefined : true}
          className={cn(
            'pointer-events-auto flex flex-col',
            grouped
              ? 'max-w-[calc(var(--group-room,100vw)-72px)] min-w-min'
              : type !== 'group' && 'max-w-full',
            position &&
              type === 'group' &&
              settings?.background === 'none' &&
              '[--group-room:calc(100vw+40px)]',
            dragOffset,
            look.boxed && !popupButton && 'glass page-fade box-border',
            layer,
            staysShown && 'visible',
            type === 'quoteInfo' && !position && (legacy ? '-mt-2.5' : 'mx-2.5 mb-2.5'),
            moved &&
              '[&_.animate-in]:[animation-duration:0s]! [&_.page-fade]:[animation-duration:0s]! [&.page-fade]:[animation-duration:0s]!',
            width === null ? 'items-center' : 'items-stretch',
            position && (stacked ? 'fixed' : 'absolute'),
            inStack && 'relative shrink-0',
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
              ...look.style,
              ...(inStack && { order: stackOrder(item) }),
              ...(position && placementStyle(position)),
              ...(position && !asButton && clearOfEdges(position, photo, buttons)),
              ...(position && type === 'search' && besideButtons(position, photo, buttons)),
              ...(width !== null && { width }),
              ...(height !== null && { height }),
            } as CSSProperties
          }
        >
          <WidgetBoundary item={item}>{children}</WidgetBoundary>
        </div>
      </WidgetMenu>
    </WidgetScope>
  );
}
