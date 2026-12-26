import { expect, test } from 'vitest';

import { suggestName } from '@/features/quicklinks/api/links/suggest-name';

test.each([
  ['github.com', 'GitHub'],
  ['https://www.example.com/page', 'Example'],
  ['bbc.co.uk/news', 'BBC'],
  ['mail.google.com', 'Google Mail'],
  ['my-site.dev', 'My Site'],
  ['localhost:3000', 'Localhost'],
  ['192.168.1.1', '192.168.1.1'],
  ['', ''],
  ['not a site', ''],
])('names %s', (address, name) => {
  expect(suggestName(address)).toBe(name);
});
