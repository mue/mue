import { expect, it } from 'vitest';

import { splitQuotes } from '@/features/quote/api/split-quotes';

const quote = (text: string, author = '') => ({ quote: text, author });

it.each([
  ['Be kind - Ada Lovelace', quote('Be kind', 'Ada Lovelace')],
  ['“Be kind.” —Ada', quote('Be kind.', 'Ada')],
  ['"Be kind" - Martin Luther King Jr.', quote('Be kind', 'Martin Luther King Jr.')],
  ['3. Be kind', quote('Be kind')],
  ['• Be kind – Ada', quote('Be kind', 'Ada')],
  ['Be kind\tAda', quote('Be kind', 'Ada')],
  ['"Be kind, always", "Ada"', quote('Be kind, always', 'Ada')],
  ['Be kind, be brave, be you', quote('Be kind, be brave, be you')],
  ['Well-known words', quote('Well-known words')],
  ['Try again - it works.', quote('Try again - it works.')],
  ['Be kind - and be brave', quote('Be kind - and be brave')],
  ['"One" and "two"', quote('"One" and "two"')],
])('reads %j', (line, expected) => {
  expect(splitQuotes(line)).toEqual([expected]);
});

it('splits a list, and takes an author from the line below', () => {
  expect(splitQuotes('Be kind\n— Ada\n\nBe brave - Grace\r\nBe you')).toEqual([
    quote('Be kind', 'Ada'),
    quote('Be brave', 'Grace'),
    quote('Be you'),
  ]);
});
