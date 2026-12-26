import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';

import { addWidget } from '@/features/widgets/api/items/add';
import { checkEmbed, isPublicSite } from '@/features/widgets/embed/embed-check';

const BBC = 'https://www.bbc.co.uk/';

const respond = (refused: boolean | null) => {
  const request = vi.fn(async () => Response.json({ refused }));

  vi.stubGlobal('fetch', request);
  return request;
};

let id: string;

beforeEach(() => {
  setSetting('app.offlineMode', false);
  id = addWidget('embed');
  setSetting('embed.url', BBC, id);
});

afterEach(() => vi.unstubAllGlobals());

it('remembers the address of a site that refuses', async () => {
  respond(true);

  expect(await checkEmbed(id)).toBe('refused');
  expect(getSetting('embed.refusedUrl', id)).toBe(BBC);
});

it('forgets it once the site allows embedding', async () => {
  setSetting('embed.refusedUrl', BBC, id);
  respond(false);

  expect(await checkEmbed(id)).toBe('works');
  expect(getSetting('embed.refusedUrl', id)).toBe('');
});

it('keeps the embed when there is no clear answer', async () => {
  respond(null);

  expect(await checkEmbed(id)).toBe('unknown');
  expect(getSetting('embed.refusedUrl', id)).toBe('');
});

it('ignores the answer for an address that has since changed', async () => {
  respond(true);

  const check = checkEmbed(id);

  setSetting('embed.url', 'https://example.com/', id);
  await check;

  expect(getSetting('embed.refusedUrl', id)).toBe('');
});

it('sends nothing in offline mode', async () => {
  const request = respond(true);

  setSetting('app.offlineMode', true);

  expect(await checkEmbed(id)).toBe('unknown');
  expect(request).not.toHaveBeenCalled();
});

it('leaves sign-in details and fragments out of the request', async () => {
  const request = respond(false);

  setSetting('embed.url', 'https://user:secret@example.com/page#part', id);
  await checkEmbed(id);

  expect(request).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({ body: 'https://example.com/page' }),
  );
});

it.each([
  ['https://www.bbc.co.uk/', true],
  ['http://localhost:3000/', false],
  ['http://192.168.1.10/', false],
  ['http://[fe80::1]/', false],
  ['http://homeassistant.local/', false],
  ['https://example.com:8123/', false],
  ['http://nas/', false],
])('treats %s as public: %s', (address, expected) => {
  expect(isPublicSite(address)).toBe(expected);
});
