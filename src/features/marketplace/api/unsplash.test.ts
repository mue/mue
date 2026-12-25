import { expect, it, test } from 'vitest';

import { collectionFromLink, listOf } from '@/features/marketplace/api/unsplash';

test.each([
  ['https://unsplash.com/collections/317099/unsplash-editorial', '317099'],
  ['unsplash.com/collections/SxeKQtPuR0U', 'SxeKQtPuR0U'],
  ['https://unsplash.com/pt-br/collections/e9-QAhrwZ5Q/arquitetura', 'e9-QAhrwZ5Q'],
  ['https://unsplash.com/photos/317099', null],
  ['misty forest', null],
])('finds the collection in "%s"', (text, id) => {
  expect(collectionFromLink(text)).toBe(id);
});

it('reads the ids people typed before', () => {
  expect(listOf(' 123456, 654321 ,')).toEqual(['123456', '654321']);
  expect(listOf(undefined)).toEqual([]);
});
