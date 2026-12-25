import { expect, test } from 'vitest';

import { parseLocation } from '@/app/router';
import { moveBetween, placeOf } from '@/features/main-modal/page-move';

const move = (from: string, to: string) => {
  return moveBetween(placeOf(parseLocation(from)), placeOf(parseLocation(to)));
};

test.each([
  ['/settings/background', '/settings/general', 'down'],
  ['/settings/general', '/settings/background', 'up'],
  ['/settings/general/language', '/library/added', 'down'],
  ['/discover/all', '/settings/widgets/time', 'up'],
  ['/settings/general', '/settings/general/language', 'in'],
  ['/settings/general/language', '/settings/general', 'out'],
  ['/settings/widgets/time', '/settings/widgets/time/font', 'in'],
  ['/settings/widgets/time/font', '/settings/widgets/time', 'out'],
  ['/settings/widgets', '/settings/widgets/add', 'next'],
  ['/settings/widgets/add', '/settings/widgets', 'previous'],
  ['/settings/widgets/add', '/settings/widgets/time', 'in'],
  ['/settings/widgets/time', '/settings/widgets/add', 'out'],
  ['/discover/all', '/discover/item/taj', null],
  ['/settings/general', '/settings/general', null],
])('going from %s to %s', (from, to, expected) => {
  expect(move(from, to)).toBe(expected);
});
