import { cn } from 'cn';
import { MoveIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';
import { settingsStore } from '@/lib/settings';

import { KeyHint } from '@/features/keybinds/key-hint';
import type { KeybindAction } from '@/features/keybinds/settings';
import { dockRoom } from '@/features/quicklinks/components/dock';
import { type Rect } from '@/features/widgets/api/geometry/anchors';
import { pillLift } from '@/features/widgets/api/geometry/buttons';
import { isShownAsButton } from '@/features/widgets/api/items/read';
import { useShownWidgets } from '@/features/widgets/api/items/use-items';
import { isPair } from '@/features/widgets/api/pairs';
import { measureWidget, screenSize, widgetElement } from '@/features/widgets/editor/measure';
import { MoveGuides } from '@/features/widgets/editor/moving/move-guides';
import { textTop } from '@/features/widgets/editor/moving/text-top';
import { useMove } from '@/features/widgets/editor/moving/use-move';
import { editorPath } from '@/features/widgets/editor/route';
import { isButton } from '@/features/widgets/registry/registry';
import { useWidgetNames } from '@/features/widgets/registry/widget-types';
import type { WidgetItem, WidgetType } from '@/features/widgets/settings';

const SHOW_DELAY = 350;
const SWITCH_DELAY = 120;
const REST_RADIUS = 12;
const BUTTON_SHOW_DELAY = 450;
const FADE = 200;
const HIDE_DELAY = 250;
const IFRAME_HIDE_DELAY = 1500;

const ABOVE = 16;
const INSIDE = 28;
const HALF_HEIGHT = 11;
const ABOVE_TEXT = 28;
const ABOVE_DOCK = 25;

const PLAIN_TEXT = new Set<WidgetType>([
  'countdown',
  'custom',
  'date',
  'greeting',
  'message',
  'quote',
  'quoteInfo',
  'time',
]);

const KEYBINDS: Partial<Record<WidgetType, KeybindAction>> = {
  maximise: 'maximise',
  settingsButton: 'settings',
};

type Target = { id: string; rect: Rect; lift: number; button: boolean };

const isSmallButton = (item: WidgetItem) => {
  return isButton(item.type) || isShownAsButton(settingsStore.getState(), item);
};

const isPlainText = ({ id, type }: WidgetItem) => {
  return PLAIN_TEXT.has(type) && !widgetElement(id)?.firstElementChild?.matches('.glass');
};

function liftOf(item: WidgetItem, rect: Rect) {
  if (isSmallButton(item)) {
    const popup = document.querySelector<HTMLElement>(
      `[data-widget-popup='${CSS.escape(item.id)}']`,
    );

    return pillLift(rect, screenSize(), popup && (popup.dataset.side === 'top' ? 'top' : 'bottom'));
  }

  const element = widgetElement(item.id);
  const room = item.type === 'quicklinks' ? dockRoom(element) : null;

  if (room !== null) {
    return ABOVE_DOCK + room;
  }

  if (!isPlainText(item)) {
    return HALF_HEIGHT;
  }

  const top = (element && textTop(element)) ?? rect.y;

  return ABOVE_TEXT - (top - rect.y);
}

export default function MoveHandle() {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();

  const [target, setTarget] = useState<Target | null>(null);
  const [leaving, setLeaving] = useState(false);

  const handle = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const waitingFor = useRef<string | null>(null);
  const restingAt = useRef({ x: 0, y: 0 });

  const { drag, startMove } = useMove({
    onClick: (id) => navigate(editorPath(id)),
    onDrop: (landed) => setTarget((current) => current && { ...current, rect: landed }),
  });

  const item = shown.find(({ id }) => id === target?.id);
  const rect = drag?.rect ?? target?.rect;

  const targetAt = (x: number, y: number): Target | null => {
    const near = shown.flatMap((widget) => {
      const { id } = widget;

      if (isPair(shown, widget)) {
        return [];
      }

      const box = measureWidget(id);
      const whole = isPlainText(widget) || isSmallButton(widget);
      const reach = !box ? 0 : whole ? box.height : Math.min(INSIDE, box.height / 2);

      const inside =
        box?.width &&
        x >= box.x &&
        x <= box.x + box.width &&
        y >= box.y - ABOVE &&
        y <= box.y + reach;

      return inside ? [{ widget, rect: box }] : [];
    });

    const [closest] = near.toSorted((a, b) => Math.abs(y - a.rect.y) - Math.abs(y - b.rect.y));

    if (!closest) {
      return null;
    }

    const { widget, rect: box } = closest;

    return { id: widget.id, rect: box, lift: liftOf(widget, box), button: isSmallButton(widget) };
  };

  const schedule = (next: Target | null, delay: number) => {
    const id = next?.id ?? '';

    if (waitingFor.current === id) {
      return;
    }

    clearTimeout(timer.current);
    waitingFor.current = id;

    timer.current = setTimeout(() => {
      waitingFor.current = null;

      if (next) {
        setTarget(next);
        setLeaving(false);
        return;
      }

      setLeaving(true);
      timer.current = setTimeout(() => setTarget(null), FADE);
    }, delay);
  };

  const drop = () => {
    const landed = target && measureWidget(target.id);

    setTarget(landed ? { ...target, rect: landed } : null);
    schedule(null, 0);
  };

  const stay = () => {
    clearTimeout(timer.current);
    waitingFor.current = null;
    setLeaving(false);
  };

  const track = useEffectEvent((event: PointerEvent) => {
    const { target: element, clientX, clientY, buttons, pointerType } = event;

    if (drag || pointerType === 'touch' || !(element instanceof Element)) {
      return;
    }

    if (handle.current?.contains(element)) {
      stay();
      return;
    }

    const onPage = buttons === 0 && element.closest('#widgets, [data-page]');
    const next = onPage ? targetAt(clientX, clientY) : null;

    if (element.tagName === 'IFRAME') {
      schedule(null, IFRAME_HIDE_DELAY);
    } else if (next && next.id === target?.id) {
      stay();
    } else if (next) {
      const { x, y } = restingAt.current;

      if (!target && Math.hypot(clientX - x, clientY - y) > REST_RADIUS) {
        restingAt.current = { x: clientX, y: clientY };
        waitingFor.current = null;
      }

      schedule(next, target ? SWITCH_DELAY : next.button ? BUTTON_SHOW_DELAY : SHOW_DELAY);
    } else if (target) {
      if (!leaving || waitingFor.current) {
        schedule(null, leaving ? 0 : HIDE_DELAY);
      }
    } else {
      clearTimeout(timer.current);
      waitingFor.current = null;
    }
  });

  const press = useEffectEvent(({ target: element }: PointerEvent) => {
    if (!drag && !target && !handle.current?.contains(element as Node)) {
      clearTimeout(timer.current);
      waitingFor.current = null;
    }
  });

  const hide = useEffectEvent(() => {
    if (!drag && target && !leaving) {
      schedule(null, HIDE_DELAY);
    }
  });

  useEffect(() => {
    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    const onMove = (event: PointerEvent) => track(event);
    const onPress = (event: PointerEvent) => press(event);
    const onLeave = () => hide();

    document.addEventListener('pointermove', onMove, options);
    document.addEventListener('pointerover', onMove, options);
    document.addEventListener('pointerdown', onPress, options);
    document.documentElement.addEventListener('pointerleave', onLeave, options);

    return () => {
      listeners.abort();
      clearTimeout(timer.current);
    };
  }, []);

  if (!item || !rect) {
    return null;
  }

  const lift = target?.lift ?? HALF_HEIGHT;
  const keybind = KEYBINDS[item.type];

  const label = isButton(item.type)
    ? widgetElement(item.id)?.querySelector('button')?.getAttribute('aria-label')
    : null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-40 overflow-hidden select-none',
        drag ? 'cursor-grabbing' : 'pointer-events-none',
      )}
    >
      <MoveGuides guides={drag?.guides ?? []} slot={drag?.slot} />

      <div
        className="absolute top-0 left-0"
        style={{
          translate: `clamp(4px, ${rect.x + rect.width / 2}px - 50%, 100vw - 100% - 4px) ${Math.max(4, rect.y - lift)}px`,
        }}
      >
        <button
          key={item.id}
          ref={handle}
          type="button"
          tabIndex={-1}
          aria-label={t('widgets.editor.move', { name: nameOf(item.id) })}
          onMouseDown={(event) => event.preventDefault()}
          onPointerDown={(event) => startMove(event, { id: item.id, item })}
          onLostPointerCapture={drop}
          className={cn(
            'pointer-events-auto relative flex h-[22px] touch-none items-center justify-center gap-1.5 rounded-full border-0 bg-background text-[13px] whitespace-nowrap [font-family:inherit] text-foreground shadow-[0_2px_8px_rgb(0_0_0/30%)] ring-1 ring-border transition-[opacity,scale,translate] duration-250 ease-out starting:translate-y-1 starting:scale-75 starting:opacity-0 before:absolute before:-inset-2 before:content-[""] motion-reduce:transition-none',
            label ? 'px-2.5' : 'w-11 p-0',
            isSmallButton(item) && 'before:-inset-y-1',
            drag ? 'cursor-grabbing' : 'cursor-grab',
            leaving && !drag && 'pointer-events-none translate-y-1 scale-75 opacity-0 duration-200',
          )}
        >
          <MoveIcon aria-hidden />

          {label && (
            <span className="text-[12px] font-medium">
              {label}
              {keybind && <KeyHint action={keybind} className="ps-2 text-muted-foreground" />}
            </span>
          )}
        </button>
      </div>
    </div>,
    document.body,
  );
}
