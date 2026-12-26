import { cn } from 'cn';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

import { clamp, mix } from '@/components/settings/controls/colour/colour-math';
import { useT } from '@/lib/i18n';

import type { Stop } from '@/features/background/media/look/fill';

const DRAG_OFF = 44;

export const MIN_STOPS = 2;
export const MAX_STOPS = 8;

export type KeyedStop = Stop & { id: number };

export const inOrder = <T extends Stop>(stops: T[]) => stops.toSorted((a, b) => a.at - b.at);

const colourAt = (stops: Stop[], at: number) => {
  const sorted = inOrder(stops);
  const after = sorted.find((stop) => stop.at >= at) ?? sorted.at(-1)!;
  const before = sorted.findLast((stop) => stop.at <= at) ?? sorted[0]!;
  const gap = after.at - before.at;

  return mix(before.colour, after.colour, gap ? (at - before.at) / gap : 0);
};

type Props = {
  label: string;
  stops: KeyedStop[];
  selected: number;
  onSelect: (id: number) => void;
  onAdd: (stop: Stop) => void;
  onMove: (id: number, at: number) => void;
  onRemove: (id: number) => void;
};

export function GradientBar({ label, stops, selected, onSelect, onAdd, onMove, onRemove }: Props) {
  const t = useT();
  const bar = useRef<HTMLDivElement>(null);

  const [leaving, setLeaving] = useState<number | null>(null);

  const sorted = inOrder(stops);
  const removable = stops.length > MIN_STOPS;

  const positionOf = ({ clientX, clientY }: PointerEvent) => {
    const { left, top, bottom, width } = bar.current!.getBoundingClientRect();

    return {
      at: Math.round(clamp(((clientX - left) / width) * 100)),
      off: removable && (clientY < top - DRAG_OFF || clientY > bottom + DRAG_OFF),
    };
  };

  const add = (event: PointerEvent) => {
    if (event.button !== 0 || stops.length >= MAX_STOPS) {
      return;
    }

    const { at } = positionOf(event);

    onAdd({ at, colour: colourAt(stops, at) });
  };

  const drag = (event: PointerEvent<HTMLElement>, id: number) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }

    const { at, off } = positionOf(event);

    setLeaving(off ? id : null);
    onMove(id, at);
  };

  const release = (event: PointerEvent, id: number) => {
    setLeaving(null);

    if (event.type === 'pointerup' && positionOf(event).off) {
      onRemove(id);
    }
  };

  const nudge = (event: KeyboardEvent, { id, at }: KeyedStop) => {
    const step = event.shiftKey ? 10 : 1;

    const targets: Record<string, number> = {
      ArrowLeft: at - step,
      ArrowDown: at - step,
      ArrowRight: at + step,
      ArrowUp: at + step,
      Home: 0,
      End: 100,
    };

    const target = targets[event.key];

    if (target !== undefined) {
      event.preventDefault();
      onMove(id, clamp(target));
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && removable) {
      event.preventDefault();
      onRemove(id);
    }
  };

  const colours = sorted.map(({ colour, at }) => `${colour} ${at}%`).join(', ');

  return (
    <div dir="ltr" className="px-3 pt-1 pb-3">
      <div ref={bar} role="group" aria-label={label} className="relative h-9 touch-none">
        <div
          onPointerDown={add}
          className={cn(
            'absolute inset-0 -mx-3 rounded-[10px] ring-1 ring-border',
            stops.length < MAX_STOPS ? 'cursor-copy' : 'cursor-not-allowed',
          )}
          style={{ background: `linear-gradient(to right, ${colours})` }}
        />

        {sorted.map((stop, index) => {
          const { id, colour, at } = stop;
          const chosen = id === selected;

          return (
            <button
              key={id}
              type="button"
              role="slider"
              aria-label={t('background.settings.colour.number', {
                number: index + 1,
                total: stops.length,
              })}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={at}
              aria-valuetext={`${colour.toUpperCase()}, ${at}%`}
              onFocus={() => onSelect(id)}
              onKeyDown={(event) => nudge(event, stop)}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                onSelect(id);
              }}
              onPointerMove={(event) => drag(event, id)}
              onPointerUp={(event) => release(event, id)}
              onPointerCancel={(event) => release(event, id)}
              style={{ left: `${at}%`, backgroundColor: colour }}
              className={cn(
                'absolute top-1/2 box-border h-12 w-5 -translate-1/2 cursor-grab touch-none rounded-full border-3 border-solid border-white p-0 shadow-[0_0_0_1px_rgb(0_0_0/30%),0_2px_6px_rgb(0_0_0/35%)] transition-[opacity,scale] duration-150 before:absolute before:-inset-x-2 before:inset-y-0 before:content-[""] focus-visible:ring-3 focus-visible:ring-ring active:cursor-grabbing',
                chosen && 'z-1 ring-3 ring-brand',
                leaving === id && 'scale-75 opacity-40',
              )}
            />
          );
        })}
      </div>
    </div>
  );
}
