import { expect, it } from 'vitest';

import { hasOverlay, overlayStyle, videoFilter } from '@/features/background/media/look/filters';

const settings = { blur: 0, brightness: 100, amount: 100 };
const functions = (filter: string) => filter.replaceAll(/\([^)]*\)/g, '');

const active = { ...settings, blur: 4 };

const backdropOf = (options: typeof settings & { filter: string }) => {
  return overlayStyle(options).backdropFilter!;
};

it('always lists the same filters so that browsers can fade between them', () => {
  const none = { ...active, filter: 'none' };

  for (const filter of ['grayscale', 'sepia', 'invert', 'saturate', 'contrast']) {
    const chosen = { ...active, filter, amount: 50 };

    expect(backdropOf(chosen)).toContain(`${filter}(50%)`);
    expect(functions(backdropOf(chosen))).toBe(functions(backdropOf(none)));
    expect(functions(videoFilter(chosen))).toBe(functions(videoFilter(none)));
  }
});

it('lists all six filters when only the blur is on', () => {
  expect(backdropOf({ ...active, filter: 'none' })).toBe(
    'blur(4px) grayscale(0%) sepia(0%) invert(0%) saturate(100%) contrast(100%)',
  );
});

it('asks for no backdrop filter when nothing would change the photo', () => {
  for (const neutral of [
    { ...settings, filter: 'none' },
    { ...settings, filter: 'grayscale', amount: 0 },
    { ...settings, filter: 'contrast', amount: 100 },
    { ...settings, filter: 'none', brightness: 80 },
  ]) {
    expect(overlayStyle(neutral)).not.toHaveProperty('backdropFilter');
    expect(overlayStyle(neutral)).not.toHaveProperty('WebkitBackdropFilter');
  }
});

it('only needs an overlay when the photo is changed', () => {
  expect(hasOverlay({ ...settings, filter: 'none' })).toBe(false);
  expect(hasOverlay({ ...settings, filter: 'none', brightness: 80 })).toBe(true);
  expect(hasOverlay({ ...settings, filter: 'sepia' })).toBe(true);
});
