import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';

import { lazyPage } from '@/lib/loading/lazy-page';

test('renders straight away once preloaded, loading only once', async () => {
  const load = vi.fn(
    async () =>
      ({ name }: { name: string }) =>
        createElement('p', null, name),
  );
  const Page = lazyPage(load);

  await Promise.all([Page.preload(), Page.preload()]);

  expect(renderToStaticMarkup(createElement(Page, { name: 'Mue' }))).toBe('<p>Mue</p>');
  expect(load).toHaveBeenCalledTimes(1);
});
