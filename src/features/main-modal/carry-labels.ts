const CHOSEN = 'var(--foreground)';
const CHOSEN_ICON = 'var(--brand-ink)';

function chosenCopy(button: HTMLElement, origin: DOMRect) {
  const { x, y, width, height } = button.getBoundingClientRect();
  const copy = document.createElement('div');

  copy.className = button.className;
  copy.append(...[...button.childNodes].map((node) => node.cloneNode(true)));
  copy.querySelector('[data-glide]')?.remove();
  copy.querySelector('svg')?.style.setProperty('color', CHOSEN_ICON);

  Object.assign(copy.style, {
    position: 'absolute',
    left: `${x - origin.x}px`,
    top: `${y - origin.y}px`,
    width: `${width}px`,
    height: `${height}px`,
    color: CHOSEN,
    transition: 'none',
  });

  return copy;
}

export function carryLabels(mark: HTMLElement) {
  const [move] = mark.getAnimations();
  const button = mark.parentElement;
  const buttons = mark.closest('nav')?.querySelectorAll('button');

  if (!move?.effect || !button || !buttons) {
    return;
  }

  const { duration, easing } = move.effect.getTiming();
  const timing = { duration, easing };

  const from = mark.getBoundingClientRect();
  const to = button.getBoundingClientRect();
  const icon = button.querySelector(':scope > svg');
  const { color } = getComputedStyle(button);

  const labels = document.createElement('div');

  labels.style.cssText = 'position: absolute; inset: 0';
  labels.append(...[...buttons].map((each) => chosenCopy(each, to)));
  mark.append(labels);
  mark.style.zIndex = '1';
  mark.style.overflow = 'hidden';

  labels.animate(
    [
      { transform: `translate(${to.x - from.x}px, ${to.y - from.y}px)` },
      { transform: 'translate(0, 0)' },
    ],
    timing,
  );

  const waiting = [button, icon].map((element) => {
    return element?.animate([{ color }, { color }], timing);
  });

  const stop = () => {
    labels.remove();
    mark.style.zIndex = '';
    mark.style.overflow = '';
    waiting.forEach((animation) => animation?.cancel());
  };

  move.addEventListener('finish', stop);

  return stop;
}
