import { expect, it } from 'vitest';

import { fitWithin } from '@/utils/files/canvas';

it('fits a picture without enlarging or stretching it', () => {
  expect(fitWithin({ width: 7680, height: 4320 }, 3840)).toEqual({ width: 3840, height: 2160 });
  expect(fitWithin({ width: 4000, height: 8000 }, 3840)).toEqual({ width: 1920, height: 3840 });
  expect(fitWithin({ width: 1920, height: 1080 }, 3840)).toEqual({ width: 1920, height: 1080 });
});
