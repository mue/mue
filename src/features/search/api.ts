import { browser } from 'wxt/browser';

import { getSetting } from '@/lib/settings';

import { addressWith, chosenAddress, GOOGLE } from '@/features/search/engines';

function open(address: string, newTab: boolean) {
  const tab = newTab ? window.open(address, '_blank') : null;

  if (tab) {
    tab.opener = null;
  } else {
    window.location.href = address;
  }
}

export const browserCanSearch = () => Boolean(browser?.search?.query);

export function search(text: string, newTab = false) {
  const chosen =
    import.meta.env.BROWSER === 'chrome'
      ? null
      : chosenAddress(getSetting('search.engine'), getSetting('search.customUrl'), text);

  if (chosen) {
    return open(chosen, newTab);
  }

  if (!browserCanSearch()) {
    return open(addressWith(GOOGLE, text), newTab);
  }

  browser.search.query({ text, disposition: newTab ? 'NEW_TAB' : 'CURRENT_TAB' }).catch((error) => {
    console.error('Search API error:', error);
    open(addressWith(GOOGLE, text), newTab);
  });
}
