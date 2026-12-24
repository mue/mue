const NOT_KEYS = new Set([
  'Control',
  'Shift',
  'Alt',
  'AltGraph',
  'Meta',
  'CapsLock',
  'NumLock',
  'Fn',
  'Dead',
  'Process',
  'Unidentified',
]);

const MOVES_AROUND = new Set([
  'Tab',
  'Enter',
  ' ',
  'Escape',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

const BROWSER_KEYS =
  /^(?:(?:Ctrl|Meta)\+(?:Shift\+)?[ACDFHIJKLNOPRSTUVWXYZ\d]|Alt\+(?:F4|Arrow(?:Left|Right))|F(?:1|3|5|6|7|11|12))$/;

const isMac = () => navigator.platform.startsWith('Mac');

const isOtherAlphabet = (key: string) => {
  return key.length === 1 && /\p{L}/u.test(key) && !/\p{Script=Latin}/u.test(key);
};

function keyName({ key, code, altKey }: KeyboardEvent) {
  const printed = /^(?:Key|Digit)(.)$/.exec(code)?.[1];

  if (printed && (altKey || isOtherAlphabet(key))) {
    return printed;
  }

  if (NOT_KEYS.has(key)) {
    return null;
  }

  return key === ' ' ? 'Space' : key.length === 1 ? key.toUpperCase() : key;
}

export function comboOf(event: KeyboardEvent) {
  const { key, ctrlKey, altKey, shiftKey, metaKey } = event;
  const name = keyName(event);

  if (!name || (MOVES_AROUND.has(key) && !ctrlKey && !altKey && !metaKey)) {
    return null;
  }

  const typedWithShift = !altKey && name.length === 1 && !/\p{L}/u.test(name);

  return [
    ctrlKey && 'Ctrl',
    altKey && 'Alt',
    shiftKey && !typedWithShift && 'Shift',
    metaKey && 'Meta',
    name,
  ]
    .filter(Boolean)
    .join('+');
}

export const isBrowserKey = (combo: string) => BROWSER_KEYS.test(combo);

export const comboText = (combo: string) => {
  return combo.replace(/^((?:Ctrl\+|Alt\+|Shift\+)*)Meta\+/, `$1${isMac() ? 'Cmd' : 'Win'}+`);
};
