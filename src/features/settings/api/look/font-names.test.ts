import { expect, it } from 'vitest';

import { previewStack } from '@/components/settings/font-previews';

import { DEVICE_FONTS, FONT_NAMES } from '@/features/settings/api/look/fonts';

it('has a preview of every font that is downloaded', () => {
  const without = FONT_NAMES.filter((name) => !previewStack(name).startsWith("'Preview "));

  expect(without).toEqual(['Lexend Deca']);
});

it('writes fonts on the device in themselves', () => {
  expect(DEVICE_FONTS.map(previewStack)).toEqual(
    DEVICE_FONTS.map((font) => expect.stringMatching(new RegExp(`^${font}, `))),
  );
});
