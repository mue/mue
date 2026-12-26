import {
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';

import { prefersLessMotion } from '@/utils/page/less-motion';

import type { DeepLink } from '@/app/router';
import { moveBetween, placeOf, type Move } from '@/features/main-modal/page-move';

const LEAVE = 60;
const TURN = 40;
const ARRIVE = 200;

const STARTS: Record<Move, [x: number, y: number]> = {
  down: [0, 6],
  up: [0, -6],
  in: [8, 0],
  out: [-8, 0],
  next: [8, 0],
  previous: [-8, 0],
};

const isTab = (move: Move | null) => move === 'next' || move === 'previous';

function shiftOf(content: Element, move: Move) {
  const [x, y] = STARTS[move];
  const side = getComputedStyle(content).direction === 'rtl' ? -1 : 1;

  return `${x * side}px ${y}px`;
}

function leave(content: HTMLElement) {
  return [...content.children].map((element) => {
    return element.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: LEAVE,
      easing: 'ease-out',
      fill: 'forwards',
    });
  });
}

function arrive(content: HTMLElement, move: Move) {
  const translate = shiftOf(content, move);

  const parts = isTab(move)
    ? content.querySelectorAll('[role="tabpanel"][data-state="active"]')
    : content.children;

  for (const part of parts) {
    part.animate(
      [
        { opacity: 0, translate },
        { opacity: 1, translate: '0 0' },
      ],
      { duration: ARRIVE, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
  }
}

export function usePageMotion(current: DeepLink, content: RefObject<HTMLElement | null>) {
  const [left, setLeft] = useState(current);

  const place = placeOf(current);
  const move = moveBetween(placeOf(left), place);
  const waiting = move !== null && !isTab(move) && !prefersLessMotion();

  if (!waiting && left !== current) {
    setLeft(current);
  }

  const settled = useDeferredValue(waiting ? left : current);
  const shown = placeOf(settled);
  const away = shown !== place;

  const last = useRef(shown);
  const scrolled = useRef(new Map<string, number>());

  const turn = useEffectEvent(() => setLeft(current));

  const depart = useEffectEvent(() => {
    const element = content.current;
    const next = moveBetween(shown, place);

    if (!element || !next || isTab(next)) {
      return [];
    }

    scrolled.current.set(shown, element.scrollTop);

    return prefersLessMotion() ? [] : leave(element);
  });

  const settle = useEffectEvent(() => {
    const element = content.current;
    const made = moveBetween(last.current, shown);

    last.current = shown;

    if (!element || !made) {
      return;
    }

    if (!isTab(made)) {
      element.scrollTo(0, made === 'out' ? (scrolled.current.get(shown) ?? 0) : 0);
    }

    if (!prefersLessMotion()) {
      arrive(element, made);
    }
  });

  useEffect(() => {
    if (!waiting) {
      return;
    }

    const timer = setTimeout(turn, TURN);

    return () => clearTimeout(timer);
  }, [waiting, left]);

  useLayoutEffect(() => {
    if (!away) {
      return;
    }

    const leaving = depart();

    return () => leaving.forEach((animation) => animation.cancel());
  }, [away]);

  useLayoutEffect(() => settle(), [shown]);

  return settled;
}
