import {
  contains,
  isVertical,
  nearestBox,
  type Box,
  type Direction,
} from '@/lib/spatial-navigation/boxes';
import { keepsArrow } from '@/lib/spatial-navigation/keeps-arrow';

type Options = {
  canEnter?: (frame: HTMLIFrameElement) => boolean;
  onEnter?: (frame: HTMLIFrameElement, direction: Direction, from: Box) => void;
};

const DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

const FOCUSABLE = 'a[href], button, input, select, textarea, iframe, [tabindex]';
const DIALOG = '[role="dialog"]:not([data-side])';
const OWN_KEYS_DIALOG = '[aria-modal="true"]:not([data-state])';
const FLOATING = 'body > [data-radix-popper-content-wrapper]';

const CHOICE_TYPES = ['radio', 'checkbox'];
const FAR = 0.5;
const SCROLL_STEP = 0.4;

const viewport = (): Box => {
  return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
};

function documentScroller() {
  const page = document.scrollingElement;
  const locked = getComputedStyle(document.body).overflowY === 'hidden';

  return page && !locked && page.scrollHeight > page.clientHeight ? page : null;
}

function areaOf(scroller: Element | null): Box {
  return scroller && scroller !== document.scrollingElement
    ? scroller.getBoundingClientRect()
    : viewport();
}

function scrollerOf(element: Element) {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const scrolls = /auto|scroll/.test(getComputedStyle(parent).overflowY);

    if (scrolls && parent.scrollHeight > parent.clientHeight) {
      return parent;
    }
  }

  return documentScroller();
}

function scopeOf(active: Element | null): ParentNode {
  const around = active?.closest(`${DIALOG}, ${FLOATING}`);
  const open = document.querySelectorAll(`${DIALOG}[data-state="open"]`);

  return around ?? open[open.length - 1] ?? document;
}

const canFocus = (element: HTMLElement, canEnter?: Options['canEnter']) => {
  return (
    (!(element instanceof HTMLIFrameElement) || canEnter?.(element) === true) &&
    element.tabIndex >= 0 &&
    !element.matches(':disabled, [data-widget-box], input[type="range"] ~ label input') &&
    !element.closest('[inert], [aria-hidden="true"]') &&
    element.checkVisibility({ visibilityProperty: true }) &&
    element.getBoundingClientRect().width > 0
  );
};

function startBox(scope: ParentNode, direction: Direction): Box {
  const area = scope instanceof Element ? scope.getBoundingClientRect() : viewport();
  const x = direction === 'left' ? area.right : area.left;
  const y = direction === 'up' ? area.bottom : area.top;

  return { left: x, right: x, top: y, bottom: y };
}

function scrollStep(scroller: Element, direction: Direction) {
  const { scrollTop, clientHeight, scrollHeight } = scroller;
  const up = direction === 'up';
  const canScroll = up ? scrollTop > 0 : scrollTop + clientHeight < scrollHeight - 1;
  const top = clientHeight * SCROLL_STEP * (up ? -1 : 1);

  return canScroll ? () => scroller.scrollBy({ top }) : undefined;
}

function isFarFrom(area: Box, box: Box) {
  const reach = (area.bottom - area.top) * FAR;

  return box.top > area.bottom + reach || box.bottom < area.top - reach;
}

function linesUpWith(bar: Element | null, from: Box) {
  const area = bar?.getBoundingClientRect();

  return !area || (area.left <= from.right && area.right >= from.left);
}

function focusOn(element: HTMLElement, direction: Direction, from: Box, { onEnter }: Options) {
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  if (element instanceof HTMLIFrameElement) {
    onEnter?.(element, direction, from);
  }
}

function nextMove(
  active: Element | null,
  scope: ParentNode,
  direction: Direction,
  options: Options,
  start?: Box,
) {
  const from = start ?? active?.getBoundingClientRect() ?? startBox(scope, direction);
  const pageArea = scope === document ? documentScroller() : null;
  const scroller = active ? scrollerOf(active) : pageArea;
  const bar = active?.closest('nav') ?? null;

  const candidates = [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)]
    .filter((element) => element !== active && canFocus(element, options.canEnter))
    .map((element) => ({
      element,
      scroller: scrollerOf(element),
      bar: element.closest('nav'),
      box: element.getBoundingClientRect(),
    }));

  const pick = (choices: typeof candidates, inLine: boolean) => {
    const boxes = choices.map(({ box }) => box);

    return choices[nearestBox(from, boxes, direction, inLine)];
  };

  const siblings = candidates.filter((candidate) => {
    const reachable = scroller || contains(viewport(), candidate.box);

    return reachable && candidate.scroller === scroller && candidate.bar === bar;
  });

  const visible = candidates.filter((candidate) => {
    const { box } = candidate;
    const area = areaOf(candidate.scroller);

    return (
      contains(area, box) && (!active || !isVertical(direction) || linesUpWith(candidate.bar, from))
    );
  });

  const near = active ? pick(siblings, !isVertical(direction)) : pick(visible, false);

  const scroll = scroller && isVertical(direction) && scrollStep(scroller, direction);

  if (scroll && (!near || isFarFrom(areaOf(scroller), near.box))) {
    return scroll;
  }

  const anywhere = scroller ? visible.filter((candidate) => candidate.bar) : visible;
  const target = near ?? pick(visible, !isVertical(direction)) ?? pick(anywhere, false);

  return target && (() => focusOn(target.element, direction, from, options));
}

export function moveFrom(start: Box, direction: Direction, options: Options = {}) {
  const active = document.activeElement;
  const within = active instanceof HTMLIFrameElement ? active : null;

  nextMove(within, scopeOf(within), direction, options, start)?.();
}

export function startSpatialNavigation(options: Options = {}) {
  let lastOnPage: HTMLElement | null = null;

  const remember = ({ target }: FocusEvent) => {
    if (target instanceof HTMLElement && !target.closest(`${DIALOG}, ${FLOATING}`)) {
      lastOnPage = target;
    }
  };

  const navigate = (event: KeyboardEvent) => {
    const { altKey, ctrlKey, metaKey, shiftKey, isComposing } = event;

    if (altKey || ctrlKey || metaKey || shiftKey || isComposing) {
      return;
    }

    if (document.querySelector(OWN_KEYS_DIALOG)) {
      return;
    }

    const focused = document.activeElement;

    if (
      event.key === 'Enter' &&
      focused instanceof HTMLInputElement &&
      CHOICE_TYPES.includes(focused.type)
    ) {
      event.preventDefault();
      focused.click();
      return;
    }

    const direction = DIRECTIONS[event.key];

    if (!direction) {
      return;
    }

    const resting = !focused || focused === document.body || focused.matches(DIALOG);
    const active = resting ? null : focused;

    if (active && keepsArrow(active, direction)) {
      return;
    }

    const scope = scopeOf(focused);
    const returns =
      !active && scope === document && lastOnPage?.isConnected && canFocus(lastOnPage);
    const move = returns ? () => lastOnPage?.focus() : nextMove(active, scope, direction, options);

    event.stopPropagation();

    if (move) {
      event.preventDefault();
      move();
    }
  };

  window.addEventListener('focusin', remember);
  window.addEventListener('keydown', navigate, true);

  return () => {
    window.removeEventListener('focusin', remember);
    window.removeEventListener('keydown', navigate, true);
  };
}
