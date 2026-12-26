import { afterEach, expect, it, vi } from 'vitest';

import { getTitleFromUrl } from '@/features/quicklinks/api/links/get-title-from-url';

const answer = (response: Response | Error) => {
  vi.stubGlobal('fetch', async () => {
    if (response instanceof Error) {
      throw response;
    }

    return response;
  });
};

afterEach(() => vi.unstubAllGlobals());

it('uses the title of the page', async () => {
  answer(new Response('<title> Mue &amp; friends </title>'));
  expect(await getTitleFromUrl('https://muetab.com/blog')).toBe('Mue & friends');
});

it.each([
  ['has no title', new Response('<p>Hello</p>')],
  ['answers with an error', new Response('<title>Not found</title>', { status: 404 })],
  ['cannot be reached', new Error('offline')],
])('uses the name of the site when the page %s', async (_, response) => {
  answer(response);
  expect(await getTitleFromUrl('https://www.muetab.com/blog')).toBe('muetab.com');
});

it('keeps what was typed when it is not an address', async () => {
  answer(new Error('invalid'));
  expect(await getTitleFromUrl('not an address')).toBe('not an address');
});
