export type Direction = 'up' | 'down' | 'left' | 'right';
export type Box = { left: number; top: number; right: number; bottom: number };

type Options = {
  canEnter?: (frame: HTMLIFrameElement) => boolean;
  onEnter?: (frame: HTMLIFrameElement, direction: Direction, from: Box) => void;
  onEdge?: (direction: Direction, from: Box) => void;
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

const OWN_ARROWS =
  '[role="menu"], [role="listbox"], [role="grid"], [cmdk-root], [data-widget-box], [aria-roledescription="sortable"][aria-pressed="true"]';

const TEXT_TYPES = ['text', 'search', 'url', 'tel', 'password', 'email', 'number'];
const CHOICE_TYPES = ['radio', 'checkbox'];
const DATE_TYPES = ['date', 'time', 'datetime-local', 'month', 'week'];

const SIDEWAYS_COST = 0.3;
const FAR = 0.5;
const SCROLL_STEP = 0.4;

const isVertical = (direction: Direction) => direction === 'up' || direction === 'down';

function towards(box: Box, direction: Direction) {
  const { left, top, right, bottom } = box;

  return {
    down: { near: top, far: bottom, start: left, end: right },
    up: { near: -bottom, far: -top, start: left, end: right },
    right: { near: left, far: right, start: top, end: bottom },
    left: { near: -right, far: -left, start: top, end: bottom },
  }[direction];
}

export function nearestBox(from: Box, boxes: Box[], direction: Direction, inLine = false) {
  const origin = towards(from, direction);
  const middle = (origin.near + origin.far) / 2;

  let best = -1;
  let bestCost = Infinity;

  boxes.forEach((box, index) => {
    const target = towards(box, direction);
    const sideways = Math.max(0, target.start - origin.end, origin.start - target.end);

    if (target.near < middle || target.far <= origin.far || (inLine && sideways > 0)) {
      return;
    }

    const cost = Math.max(0, target.near - origin.far) + sideways * SIDEWAYS_COST;

    if (cost < bestCost) {
      best = index;
      bestCost = cost;
    }
  });

  return best;
}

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

function keepsArrow(active: Element, direction: Direction) {
  if (active.closest(OWN_ARROWS)) {
    return true;
  }

  if (active instanceof HTMLTextAreaElement) {
    const { selectionStart, selectionEnd, value } = active;
    const leaves =
      (direction === 'up' && selectionEnd === 0) ||
      (direction === 'down' && selectionStart === value.length);

    return !leaves;
  }

  if (active instanceof HTMLSelectElement) {
    return true;
  }

  if (!(active instanceof HTMLInputElement)) {
    return false;
  }

  if (DATE_TYPES.includes(active.type)) {
    return true;
  }

  if (isVertical(direction)) {
    return false;
  }

  if (TEXT_TYPES.includes(active.type)) {
    const { selectionStart, selectionEnd, value } = active;

    return direction === 'left' ? selectionEnd !== 0 : selectionStart !== value.length;
  }

  return active.type === 'range';
}

const viewport = (): Box => {
  return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
};

function startBox(scope: ParentNode, direction: Direction): Box {
  const area = scope instanceof Element ? scope.getBoundingClientRect() : viewport();
  const x = direction === 'left' ? area.right : area.left;
  const y = direction === 'up' ? area.bottom : area.top;

  return { left: x, right: x, top: y, bottom: y };
}

export function edgeBox(area: Box, along: Box, side: Direction): Box {
  if (isVertical(side)) {
    const y = side === 'up' ? area.top : area.bottom;

    return { left: along.left, right: along.right, top: y, bottom: y };
  }

  const x = side === 'left' ? area.left : area.right;

  return { left: x, right: x, top: along.top, bottom: along.bottom };
}

function contains(area: Box, box: Box) {
  const x = (box.left + box.right) / 2;
  const y = (box.top + box.bottom) / 2;

  return x >= area.left && x <= area.right && y >= area.top && y <= area.bottom;
}

function scrollStep(scroller: Element, direction: Direction) {
  const { scrollTop, clientHeight, scrollHeight } = scroller;
  const up = direction === 'up';
  const canScroll = up ? scrollTop > 0 : scrollTop + clientHeight < scrollHeight - 1;
  const top = clientHeight * SCROLL_STEP * (up ? -1 : 1);

  return canScroll ? () => scroller.scrollBy({ top }) : undefined;
}

function linesUpWith(bar: Element | null, from: Box) {
  const area = bar?.getBoundingClientRect();

  return !area || (area.left <= from.right && area.right >= from.left);
}

function findTarget(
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

  if (scroller && isVertical(direction)) {
    const area = areaOf(scroller);
    const reach = (area.bottom - area.top) * FAR;
    const scroll = scrollStep(scroller, direction);

    const outOfReach =
      !near || near.box.top > area.bottom + reach || near.box.bottom < area.top - reach;

    if (scroll && outOfReach) {
      return scroll;
    }
  }

  const anywhere = scroller ? visible.filter((candidate) => candidate.bar) : visible;
  const target = near ?? pick(visible, !isVertical(direction)) ?? pick(anywhere, false);

  return (
    target &&
    (() => {
      target.element.focus({ preventScroll: true });
      target.element.scrollIntoView({ block: 'nearest', inline: 'nearest' });

      if (target.element instanceof HTMLIFrameElement) {
        options.onEnter?.(target.element, direction, from);
      }
    })
  );
}

export function moveFrom(start: Box, direction: Direction, options: Options = {}) {
  const active = document.activeElement;
  const within = active instanceof HTMLIFrameElement ? active : null;

  findTarget(within, scopeOf(within), direction, options, start)?.();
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
    const move = returns
      ? () => lastOnPage?.focus()
      : findTarget(active, scope, direction, options);

    event.stopPropagation();

    if (move) {
      event.preventDefault();
      move();
      return;
    }

    if (scope === document) {
      options.onEdge?.(direction, active?.getBoundingClientRect() ?? viewport());
    }
  };

  window.addEventListener('focusin', remember);
  window.addEventListener('keydown', navigate, true);

  return () => {
    window.removeEventListener('focusin', remember);
    window.removeEventListener('keydown', navigate, true);
  };
}
