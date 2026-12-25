import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  type FocusEvent,
  type RefObject,
} from 'react';

const REACHABLE =
  ':is(a[href], button, input, select, textarea, [tabindex="0"]):not(:disabled, [tabindex="-1"], [inert] *)';

const OPENS_KEYBOARD = 'textarea, input:not([type="radio"], [type="checkbox"], [type="range"])';

type Place = { page: string; element: HTMLElement; index: number; label: string };

const labelOf = (element: Element) => element.ariaLabel || element.textContent || '';

const reachableIn = (root: HTMLElement) => {
  return [...root.querySelectorAll<HTMLElement>(REACHABLE)].filter((element) => {
    return element.checkVisibility();
  });
};

function focus(element: HTMLElement | null | undefined) {
  element?.focus({ preventScroll: true });

  if (element?.matches(':focus-visible')) {
    element.scrollIntoView({ block: 'nearest' });
  }
}

export function useKeptFocus(
  content: RefObject<HTMLElement | null>,
  page: string,
  heading: HTMLElement | null,
) {
  const current = useRef(page);
  const place = useRef<Place | null>(null);
  const openers = useRef(new Map<string, Place>());

  useLayoutEffect(() => {
    current.current = page;
  }, [page]);

  const remember = ({ target, currentTarget }: FocusEvent<HTMLElement>) => {
    if (!currentTarget.contains(target)) {
      return;
    }

    const index = reachableIn(currentTarget).indexOf(target);
    const next = { page, element: target, index, label: labelOf(target) };

    place.current = next;
    openers.current.set(page, next);
  };

  const recover = useEffectEvent(() => {
    const last = place.current;
    const root = content.current;

    if (!last || !root || last.element.isConnected || document.activeElement !== document.body) {
      return;
    }

    const samePage = last.page === current.current;
    const elements = reachableIn(root);
    const wanted = samePage ? last : openers.current.get(current.current);
    const distance = (element: HTMLElement) => {
      return Math.abs(elements.indexOf(element) - (wanted?.index ?? 0));
    };

    const [alike] = elements
      .filter((element) => wanted && labelOf(element) === wanted.label)
      .sort((a, b) => distance(a) - distance(b));

    const next = elements.slice(last.index).find((element) => !element.matches(OPENS_KEYBOARD));
    const nearby = samePage ? (next ?? elements.at(-1)) : null;

    focus(alike ?? nearby ?? heading?.querySelector('h1'));
  });

  useEffect(() => {
    const observer = new MutationObserver(() => recover());

    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return remember;
}
