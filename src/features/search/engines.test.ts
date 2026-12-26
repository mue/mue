import { expect, it } from 'vitest';

import { chosenAddress, ENGINES, isSearchAddress } from '@/features/search/engines';

it('leaves searching to the browser unless an engine is chosen', () => {
  expect(chosenAddress('browser', '', 'cats')).toBeNull();
  expect(chosenAddress('altavista', '', 'cats')).toBeNull();
});

it.each(ENGINES)('has an address for $name that can be used', ({ id }) => {
  const address = chosenAddress(id, '', 'cats & dogs')!;

  expect(isSearchAddress(address)).toBe(true);
  expect(address).toMatch(/=cats%20%26%20dogs$/);
});

it('puts the words where a custom address says, or at the end', () => {
  const search = (address: string) => chosenAddress('custom', address, 'a&b $& %s');

  expect(search('https://find.example/%s/all')).toBe(
    'https://find.example/a%26b%20%24%26%20%25s/all',
  );
  expect(search(' http://nas:8080/?q= ')).toBe('http://nas:8080/?q=a%26b%20%24%26%20%25s');
});

it.each(['', 'find.example/?q=', 'javascript:alert("%s")', 'https://', 'ftp://find.example/%s'])(
  'never uses %j as an address',
  (address) => {
    expect(isSearchAddress(address)).toBe(false);
    expect(chosenAddress('custom', address, 'cats')).toBeNull();
  },
);
