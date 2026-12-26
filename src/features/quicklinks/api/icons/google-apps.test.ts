import { expect, it } from 'vitest';

import { googleAppIcon } from '@/features/quicklinks/api/icons/google-apps';

it.each([
  ['https://docs.google.com/spreadsheets/u/0', 'Google Sheets'],
  ['docs.google.com/document/d/1', 'Google Docs'],
  ['https://www.google.com/maps', 'Google Maps'],
  ['https://www.google.com', undefined],
])('knows which app %s is', (address, title) => {
  expect(googleAppIcon(address)?.title).toBe(title);
});
