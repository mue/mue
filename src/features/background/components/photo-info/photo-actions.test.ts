import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { download } from '@/features/background/components/photo-info/photo-actions';

const address = 'https://i.imgur.com/a.png';

const open = vi.fn();
const fetched = vi.fn(() => Promise.resolve(new Response('photo')));

beforeEach(() => {
  resetStorage();
  open.mockClear();
  fetched.mockClear();
  vi.stubGlobal('open', open);
  vi.stubGlobal('fetch', fetched);
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:photo');
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('opens a photo that loads through DuckDuckGo, because its answer cannot be read', async () => {
  expect(await download({ url: address })).toBe(false);
  expect(fetched).not.toHaveBeenCalled();

  expect(open).toHaveBeenCalledWith(
    `https://proxy.duckduckgo.com/iu/?u=${encodeURIComponent(address)}`,
    '_blank',
    'noopener,noreferrer',
  );
});

it('saves every other photo', async () => {
  for (const info of [{ url: 'https://a/1.jpg' }, { url: address, private: true }]) {
    expect(await download(info)).toBe(true);
    expect(fetched).toHaveBeenLastCalledWith(info.url);
  }

  expect(open).not.toHaveBeenCalled();
});
