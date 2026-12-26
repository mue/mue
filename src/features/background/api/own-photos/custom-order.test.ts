import { expect, it } from 'vitest';

import { nextInOrder } from '@/features/background/api/own-photos/custom-order';

const backgrounds = [
  { id: 1, url: 'c', name: 'C' },
  { id: 2, url: 'a', name: 'A' },
  { id: 3, url: 'b', name: 'B' },
];

it('goes through the images as they are sorted and starts again', () => {
  const order: number[] = [];
  let shown: number | undefined;

  for (let step = 0; step < 4; step++) {
    shown = nextInOrder(backgrounds, 'name_asc', shown).id;
    order.push(shown!);
  }

  expect(order).toEqual([2, 3, 1, 2]);
});

it('starts from the first when the shown image is gone', () => {
  expect(nextInOrder(backgrounds, 'name_desc', 99).id).toBe(1);
});
