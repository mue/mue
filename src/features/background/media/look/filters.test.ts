import { expect, it } from 'vitest';

import { overlayStyle, videoFilter } from '@/features/background/media/look/filters';

const settings = { blur: 0, brightness: 100, amount: 100 };
const functions = (filter: string) => filter.replaceAll(/\([^)]*\)/g, '');

it('always lists the same filters so that browsers can fade between them', () => {
  const none = { ...settings, filter: 'none' };

  for (const filter of ['grayscale', 'sepia', 'invert', 'saturate', 'contrast']) {
    const chosen = { ...settings, filter };

    expect(overlayStyle(chosen).backdropFilter).toContain(`${filter}(100%)`);

    expect(functions(overlayStyle(chosen).backdropFilter)).toBe(
      functions(overlayStyle(none).backdropFilter),
    );

    expect(functions(videoFilter(chosen))).toBe(functions(videoFilter(none)));
  }
});

it('leaves the photo as it is without a filter', () => {
  expect(overlayStyle({ ...settings, filter: 'none' }).backdropFilter).toBe(
    'blur(0px) grayscale(0%) sepia(0%) invert(0%) saturate(100%) contrast(100%)',
  );
});
