import { expect, it } from 'vitest';

import {
  hexToHsv,
  hsvToHex,
  mix,
  parseColour,
} from '@/components/settings/controls/colour/colour-math';

it.each(['#ff5c25', '#330d4f', '#ffffff', '#000000', '#7f7f7f', '#00ff88', '#1a2a6c'])(
  'turns %s into a hue and back',
  (colour) => {
    expect(hsvToHex(hexToHsv(colour))).toBe(colour);
  },
);

it('reads the ways people type a colour', () => {
  expect(parseColour('#F80')).toBe('#ff8800');
  expect(parseColour('ff5c25')).toBe('#ff5c25');
  expect(parseColour('rgb(255, 92, 37)')).toBe('#ff5c25');
  expect(parseColour('255 92 37')).toBe('#ff5c25');
  expect(parseColour('orange-ish')).toBeNull();
  expect(parseColour('#12345')).toBeNull();
});

it('finds the colour between two others', () => {
  expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  expect(mix('#ff0000', '#0000ff', 0)).toBe('#ff0000');
});
