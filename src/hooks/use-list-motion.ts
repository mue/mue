import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import { prefersLessMotion } from '@/utils/page/less-motion';
import { zoomOf } from '@/utils/page/zoom-of';

type Row = { element: HTMLElement; top: number };
type Snapshot = { rows: Map<string, Row>; height: number };

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const MOVE = { duration: 300, easing: EASE };
const ENTER = { duration: 250, easing: EASE };
const EXIT = { duration: 180, easing: EASE };

const rowsOf = (list: HTMLElement) => {
  return [...list.querySelectorAll<HTMLElement>(':scope > [data-row]')];
};

function measure(list: HTMLElement): Snapshot {
  const rows = rowsOf(list);
  const last = rows.at(-1);

  return {
    rows: new Map(
      rows.map((element) => [element.dataset.row!, { element, top: element.offsetTop }]),
    ),
    height: last ? last.offsetTop + last.offsetHeight : 0,
  };
}

function measureOnScreen(list: HTMLElement): Snapshot {
  const { rows, height } = measure(list);
  const { top } = list.getBoundingClientRect();
  const zoom = zoomOf(list);

  for (const row of rows.values()) {
    row.top = (row.element.getBoundingClientRect().top - top) / zoom;
  }

  return { rows, height };
}

function fadeAway(list: HTMLElement, { element, top }: Row) {
  delete element.dataset.row;
  element.inert = true;

  Object.assign(element.style, { position: 'absolute', insetInline: '0', top: `${top}px` });
  list.append(element);

  const exit = element.animate([{}, { opacity: 0, transform: 'scale(0.97)' }], EXIT);

  exit.onfinish = () => element.remove();
  exit.oncancel = () => element.remove();
}

function play(list: HTMLElement, before: Snapshot, after: Snapshot) {
  for (const [id, { element, top }] of after.rows) {
    const previous = before.rows.get(id);

    if (!previous) {
      element.animate([{ opacity: 0, transform: 'translateY(-8px)' }, {}], ENTER);
    } else if (Math.abs(previous.top - top) > 0.5) {
      element.animate(
        [{ transform: `translateY(${previous.top - top}px)` }, { transform: 'translateY(0)' }],
        { ...MOVE, composite: 'add' },
      );
    }
  }

  for (const [id, row] of before.rows) {
    if (!after.rows.has(id)) {
      fadeAway(list, row);
    }
  }

  if (before.height !== after.height) {
    list.animate(
      [
        { height: `${before.height}px`, overflow: 'clip' },
        { height: `${after.height}px`, overflow: 'clip' },
      ],
      MOVE,
    );
  }
}

export function useListMotion(order: string) {
  const list = useRef<HTMLDivElement>(null);
  const before = useRef<Snapshot>(null);

  useLayoutEffect(() => {
    const element = list.current!;
    const previous = before.current;
    const after = measure(element);

    before.current = after;

    if (previous && !prefersLessMotion()) {
      play(element, previous, after);
    }
  }, [order]);

  useEffect(() => {
    const element = list.current!;

    const observer = new ResizeObserver(() => {
      before.current = measure(element);
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const release = useCallback(() => {
    const element = list.current!;
    const dropped = measureOnScreen(element);

    before.current = dropped;

    requestAnimationFrame(() => {
      if (before.current !== dropped) {
        return;
      }

      before.current = measure(element);

      if (!prefersLessMotion()) {
        play(element, dropped, before.current);
      }
    });
  }, []);

  return { list, release };
}
