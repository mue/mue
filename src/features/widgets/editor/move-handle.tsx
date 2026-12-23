import { cn } from 'cn';
import { MoveIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { navigate } from 'wouter/use-hash-location';

import { useT } from '@/lib/i18n';

import type { Rect } from '@/features/widgets/api/geometry';
import { useShownWidgets } from '@/features/widgets/api/items';
import { measureWidget } from '@/features/widgets/editor/measure';
import { MoveGuides } from '@/features/widgets/editor/move-guides';
import { editorPath } from '@/features/widgets/editor/route';
import { useMove } from '@/features/widgets/editor/use-move';
import type { WidgetType } from '@/features/widgets/settings';
import { useWidgetNames } from '@/features/widgets/widget-types';

const SHOW_DELAY = 120;
const HIDE_DELAY = 250;
const IFRAME_HIDE_DELAY = 1500;

const ABOVE = 16;
const INSIDE = 14;
const HALF_HEIGHT = 11;
const ABOVE_TEXT = 19;

const PLAIN_TEXT = new Set<WidgetType>(['date', 'greeting', 'message', 'quote', 'time']);

type Target = { id: string; rect: Rect };

export default function MoveHandle() {
  const t = useT();
  const shown = useShownWidgets();
  const nameOf = useWidgetNames();

  const [target, setTarget] = useState<Target | null>(null);

  const handle = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const waitingFor = useRef<string | null>(null);

  const { drag, startMove } = useMove({ onClick: (id) => navigate(editorPath(id)) });

  const item = shown.find(({ id }) => id === target?.id);
  const rect = drag?.rect ?? target?.rect;

  const targetAt = (x: number, y: number): Target | null => {
    const near = shown.flatMap(({ id }) => {
      const box = measureWidget(id);

      const inside =
        box?.width &&
        x >= box.x &&
        x <= box.x + box.width &&
        y >= box.y - ABOVE &&
        y <= box.y + Math.min(INSIDE, box.height / 2);

      return inside ? [{ id, rect: box }] : [];
    });

    return near.toSorted((a, b) => Math.abs(y - a.rect.y) - Math.abs(y - b.rect.y))[0] ?? null;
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
      setTarget(next);
    }, delay);
  };

  const stay = () => {
    clearTimeout(timer.current);
    waitingFor.current = null;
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
      schedule(next, SHOW_DELAY);
    } else if (target) {
      schedule(null, HIDE_DELAY);
    } else {
      stay();
    }
  });

  const hide = useEffectEvent(() => {
    if (!drag && target) {
      schedule(null, HIDE_DELAY);
    }
  });

  useEffect(() => {
    const listeners = new AbortController();
    const options = { signal: listeners.signal, passive: true };
    const onMove = (event: PointerEvent) => track(event);
    const onLeave = () => hide();

    document.addEventListener('pointermove', onMove, options);
    document.addEventListener('pointerover', onMove, options);
    document.documentElement.addEventListener('pointerleave', onLeave, options);

    return () => {
      listeners.abort();
      clearTimeout(timer.current);
    };
  }, []);

  if (!item || !rect) {
    return null;
  }

  const lift = PLAIN_TEXT.has(item.type) ? ABOVE_TEXT : HALF_HEIGHT;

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
          translate: `calc(${rect.x + rect.width / 2}px - 50%) ${Math.max(4, rect.y - lift)}px`,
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
          onLostPointerCapture={() => setTarget(null)}
          className={cn(
            'pointer-events-auto relative grid h-[22px] w-11 touch-none place-items-center rounded-full border-0 bg-white p-0 text-[13px] text-neutral-900 shadow-[0_2px_8px_rgb(0_0_0/30%),0_0_0_1px_rgb(0_0_0/8%)] duration-150 ease-out animate-in fade-in zoom-in-90 before:absolute before:-inset-2 before:content-[""] motion-reduce:animate-none',
            drag ? 'cursor-grabbing' : 'cursor-grab',
          )}
        >
          <MoveIcon aria-hidden />
        </button>
      </div>
    </div>,
    document.body,
  );
}
