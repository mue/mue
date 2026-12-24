import { encodeSetup, LINK_LIMITS } from '@mue/widget-kit/link';
import { expect, it } from 'vitest';

import { previewPath } from '@/features/setups/api/open-from-site';

const code = encodeSetup({ v: 1, widgets: [{ type: 'time', place: 'center' }] });
const site = 'https://muetab.com';

it('opens the preview of a setup sent by the website', () => {
  expect(previewPath({ type: 'mue:share', code }, site)).toBe(`/newtab.html#/setup/${code}`);
});

it.each([
  'https://muetab.com.evil.test',
  'https://demo.muetab.com',
  'http://muetab.com',
  'chrome-extension://abc',
  'null',
  undefined,
])('ignores %s', (origin) => {
  expect(previewPath({ type: 'mue:share', code }, origin)).toBeNull();
});

it.each([
  undefined,
  42,
  '',
  '1abc',
  '9abc',
  `${code}/../../settings`,
  `${code}#`,
  '1'.repeat(LINK_LIMITS.code + 1),
  encodeSetup({ v: 1 }),
])('ignores a bad code: %s', (bad) => {
  expect(previewPath({ type: 'mue:share', code: bad }, site)).toBeNull();
});

it('ignores other messages', () => {
  expect(previewPath(null, site)).toBeNull();
  expect(previewPath({ type: 'mue:apply', code }, site)).toBeNull();
});
