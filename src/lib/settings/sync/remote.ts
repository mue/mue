import type { Seen } from '@/lib/settings/sync/state';
import { hash } from '@/utils/values/hash';

export const TOTAL_BYTES = 102_400;
export const ITEM_BYTES = 8192;

const PREFIX = 'doc:';
const PART_BYTES = 7600;

const ESCAPED: Record<string, number> = { '<': 5, '\u2028': 3, '\u2029': 3 };

export type Items = Record<string, unknown>;

type Head = { seen: Seen; sum: string; from: string; parts: number; text: string };

export type Remote =
  | { state: 'missing' | 'incomplete' }
  | { state: 'read'; value: unknown; seen: Seen };

const encoder = new TextEncoder();

const bytesOf = (text: string) => {
  const escaped = text.match(/[<\u2028\u2029]/g) ?? [];

  return escaped.reduce((total, char) => total + ESCAPED[char]!, encoder.encode(text).length);
};

export const itemBytes = (key: string, value: unknown) => {
  return bytesOf(key) + bytesOf(JSON.stringify(value) ?? '');
};

export const totalBytes = (items: Items) => {
  return Object.entries(items).reduce((total, [key, value]) => total + itemBytes(key, value), 0);
};

export const headKey = (name: string) => `${PREFIX}${name}`;

const partKey = (name: string, device: string, part: number) => {
  return `${headKey(name)}#${device}#${part}`;
};

export const isDocumentItem = (key: string) => key.startsWith(PREFIX);

export const partsOf = (items: Items, name: string) => {
  return Object.keys(items).filter((key) => key.startsWith(`${headKey(name)}#`));
};

export function readDocument(items: Items, name: string): Remote {
  const head = items[headKey(name)] as Head | undefined;

  if (!head) {
    return { state: 'missing' };
  }

  const rest = Array.from({ length: head.parts - 1 }, (_, index) => {
    return items[partKey(name, head.from, index + 1)];
  });

  const text = [head.text, ...rest].join('');

  if (hash(text) !== head.sum) {
    return { state: 'incomplete' };
  }

  return { state: 'read', value: JSON.parse(text), seen: head.seen };
}

function split(text: string) {
  const parts: string[] = [];

  let rest = text;

  while (rest) {
    let length = Math.min(rest.length, PART_BYTES);

    while (itemBytes('', rest.slice(0, length)) > PART_BYTES) {
      length = Math.floor(length * 0.8);
    }

    if (/[\uD800-\uDBFF]/.test(rest[length - 1]!) && length > 1 && length < rest.length) {
      length -= 1;
    }

    parts.push(rest.slice(0, length));
    rest = rest.slice(length);
  }

  return parts;
}

export function writeDocument(name: string, value: unknown, seen: Seen, from: string) {
  const text = JSON.stringify(value);

  if (bytesOf(text) > TOTAL_BYTES) {
    return null;
  }

  const [first = '', ...rest] = split(text);
  const head: Head = { seen, sum: hash(text), from, parts: rest.length + 1, text: first };

  return {
    [headKey(name)]: head,
    ...Object.fromEntries(rest.map((part, index) => [partKey(name, from, index + 1), part])),
  } as Items;
}
