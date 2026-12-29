import { useEffect, useEffectEvent } from 'react';
import { createPortal } from 'react-dom';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { useSetting } from '@/lib/settings';
import { whenIdle } from '@/utils/page/when-idle';

import { columnOf } from '@/features/widgets/api/items/read';
import { useShownWidgets } from '@/features/widgets/api/items/use-items';
import { isPair } from '@/features/widgets/api/pairs';
import { Backdrop } from '@/features/widgets/editor/backdrop';
import { useWidgetRects } from '@/features/widgets/editor/measure';
import { MoveGuides } from '@/features/widgets/editor/moving/move-guides';
import { settle } from '@/features/widgets/editor/moving/push';
import { useMove } from '@/features/widgets/editor/moving/use-move';
import { useNudge, type EditorItem } from '@/features/widgets/editor/moving/use-nudge';
import { useResize } from '@/features/widgets/editor/moving/use-resize';
import { ControlPanel } from '@/features/widgets/editor/panel/control-panel';
import { EditorPanel } from '@/features/widgets/editor/panel/panel';
import { usePanelPlace } from '@/features/widgets/editor/panel/use-panel-place';
import { editorPath } from '@/features/widgets/editor/route';
import { Toolbar } from '@/features/widgets/editor/toolbar';
import { useUndo } from '@/features/widgets/editor/undo/use-undo';
import { useDeleteKey } from '@/features/widgets/editor/use-delete-key';
import { useEscape } from '@/features/widgets/editor/use-escape';
import { WidgetBox } from '@/features/widgets/editor/widget-box';
import { useWidgetActions } from '@/features/widgets/hooks';
import { VIEWS } from '@/features/widgets/registry/views';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';
import { CONTROL_IDS, isControl } from '@/features/widgets/settings';

const close = () => navigate('/');
const select = (id: string | null) => navigate(editorPath(id), { replace: true });

const focusPanel = () => {
  document.querySelector<HTMLElement>('[data-editor-panel] [data-panel-body]')?.focus();
};

export default function Editor({ selected }: { selected: string | null }) {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();
  const controls = useSetting('widgets.controls');
  const { remove } = useWidgetActions();
  const rects = useWidgetRects([...shown.map((item) => item.id), ...CONTROL_IDS]);

  const { guides, resizing, startResize } = useResize();
  const nudge = useNudge(focusPanel);

  const { drag, startMove } = useMove({
    onStart: (id) => {
      if (selected && selected !== id) {
        select(null);
      }
    },
    onClick: select,
  });

  useUndo();
  useEscape(close);

  const preloadPages = useEffectEvent(() => {
    whenIdle(() => {
      new Set(shown.map(({ type }) => type)).forEach((type) => void VIEWS[type].quick.preload());
    });
  });

  useEffect(() => preloadPages(), []);

  const current = shown.find((item) => item.id === selected);
  const control = isControl(selected) ? selected : null;
  const currentId = current?.id ?? control;
  const moving = drag !== null || resizing;

  useDeleteKey(() => current && remove(current.id));

  const place = usePanelPlace({
    id: currentId,
    slot: current
      ? `${current.position?.anchor} ${columnOf(current)}`
      : control && controls[control].anchor,
    rect: currentId ? rects[currentId] : undefined,
    moving,
  });

  const controlNames = { photo: t('widgets.editor.photo') };

  const movables: EditorItem[] = [
    ...CONTROL_IDS.map((id) => ({ id, name: controlNames[id], position: controls[id] })),
    ...shown
      .filter((item) => !isPair(shown, item))
      .map((item) => ({ id: item.id, name: nameOf(item.id), position: item.position, item })),
  ];

  const add = (id: string) => {
    select(id);
    settle(id);
  };

  return createPortal(
    <>
      <div className="fixed inset-0 z-50 overflow-hidden select-none">
        <Backdrop onAdd={add} onClose={close} />

        {movables.map((movable) => {
          const { id, item, name } = movable;
          const rect = drag?.id === id ? drag.rect : rects[id];

          if (!rect?.width) {
            return null;
          }

          return (
            <WidgetBox
              key={id}
              item={item}
              name={name}
              rect={rect}
              selected={id === selected}
              dragging={drag?.id === id}
              empty={rects[id]?.empty ?? false}
              editing={selected !== null}
              onMoveStart={(event) => startMove(event, movable)}
              onResizeStart={(event, handle) => item && startResize(event, item, handle)}
              onKeyDown={(event) => nudge(event, movable)}
              onSelect={() => select(id)}
            />
          );
        })}

        <MoveGuides guides={[...(drag?.guides ?? []), ...guides]} slot={drag?.slot} />
      </div>

      {current && place && (
        <EditorPanel
          key={current.id}
          item={current}
          place={place}
          hidden={moving}
          onSelect={select}
        />
      )}

      {control && place && (
        <ControlPanel
          key={control}
          id={control}
          title={controlNames[control]}
          place={place}
          hidden={moving}
        />
      )}

      {(!currentId || moving) && <Toolbar />}
    </>,
    document.body,
  );
}
