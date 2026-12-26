import { schema, setSetting, settingsStore } from '@/lib/settings';

import { followersOf } from '@/features/quote/api/links';
import { save, setEnabled } from '@/features/widgets/api/items/change';
import { createCopy, createId } from '@/features/widgets/api/items/create';
import { columnOf, items, isShown, findWidget } from '@/features/widgets/api/items/read';
import { pairGroup, pairUp } from '@/features/widgets/api/pairs';
import { type WidgetItem } from '@/features/widgets/settings';

const infoCopy = (quote: string): WidgetItem => {
  return createCopy('quoteInfo', { ...schema.quoteInfo, quote });
};

export function pairPinned(quote: string, info: string) {
  const follower = findWidget(info);

  if (follower?.position === null && columnOf(follower) === 'center') {
    save(pairUp(items(), quote, info, { ...pairGroup(quote), id: createId('group') }));
  }
}

export function bringInfo(quote: string) {
  const state = settingsStore.getState();

  if (followersOf(state, quote).length) {
    return;
  }

  const primary = items().find(({ id }) => id === 'quoteInfo');

  if (quote === 'quote' && primary && !isShown(state, primary)) {
    setSetting('quoteInfo.quote', quote);
    setEnabled('quoteInfo', true);
    pairPinned(quote, primary.id);
    return;
  }

  const index = items().findIndex(({ id }) => id === quote);
  const info = { ...infoCopy(quote), column: items()[index]?.column };

  save(items().toSpliced(index + 1, 0, info));
  pairPinned(quote, info.id);
}
