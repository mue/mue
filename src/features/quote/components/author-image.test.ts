import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, expect, it, vi } from 'vitest';

import { resetStorage } from '@/lib/storage/persisted';

import { updateLibrary } from '@/features/marketplace/library';
import type { QuoteData } from '@/features/quote/api/quote-loader';
import { AuthorImage } from '@/features/quote/components/author-image';

const icon = 'https://img.test/pack.png';

const draw = (quote: Partial<QuoteData>) => {
  const holder = document.createElement('div');

  act(() => {
    createRoot(holder).render(
      createElement(AuthorImage, {
        quote: { packId: 'q', fallbackauthorimg: icon, authorimg: icon, ...quote } as QuoteData,
      }),
    );
  });

  return [...holder.querySelectorAll('img')].map((image) => image.src);
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  resetStorage();
  updateLibrary({ installed: [{ id: 'q', name: 'Quotes', type: 'quotes', icon_url: icon }] });
});

it('never stands the pack icon in for a person', () => {
  expect(draw({ needsAuthorData: true })).toEqual([]);
});

it('shows the person when there is a picture of them', () => {
  const portrait = 'https://img.test/person.jpg';

  expect(draw({ needsAuthorData: true, authorimg: portrait })).toEqual([portrait]);
});

it('shows the pack icon for quotes that are not by a person', () => {
  expect(draw({ needsAuthorData: false })).toHaveLength(1);
});
