import { beforeEach, expect, it } from 'vitest';

import { getSetting, setSetting } from '@/lib/settings';
import { resetStorage } from '@/lib/storage/persisted';

import { updateLibrary } from '@/features/marketplace/library';
import { hideQuote, showQuotesAgain } from '@/features/quote/api/hidden-quotes';
import { loadQuote, selectQuote } from '@/features/quote/api/quote-loader';
import { quoteState } from '@/features/quote/state';

beforeEach(() => {
  resetStorage();

  updateLibrary({
    installed: [
      { type: 'quotes', id: 'pack', name: 'pack', quotes: [{ quote: 'One' }, { quote: 'Two' }] },
    ],
  });
});

it('shows another quote and never the hidden one', () => {
  setSetting('quote.exclude', ['Two']);
  loadQuote();
  setSetting('quote.exclude', []);

  hideQuote(null);

  expect(getSetting('quote.exclude')).toEqual(['One']);
  expect(quoteState.getState().current?.quote).toBe('"Two"');

  for (let turn = 0; turn < 10; turn += 1) {
    expect(selectQuote().quote).toBe('"Two"');
  }
});

it('stops a hidden quote being the favourite', () => {
  quoteState.setState({ favourite: loadQuote() });
  hideQuote(null);

  expect(quoteState.getState().favourite).toBeNull();
});

it('shows quotes again, and can undo that', () => {
  setSetting('quote.exclude', ['One', 'Two']);

  const undo = showQuotesAgain(['One']);

  expect(getSetting('quote.exclude')).toEqual(['Two']);
  undo();
  expect(getSetting('quote.exclude')).toEqual(['Two', 'One']);
});
