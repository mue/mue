import { browser } from 'wxt/browser';

function searchGoogle(text: string, newTab: boolean) {
  const address = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
  const tab = newTab ? window.open(address, '_blank') : null;

  if (tab) {
    tab.opener = null;
  } else {
    window.location.href = address;
  }
}

export function search(text: string, newTab = false) {
  if (!browser?.search?.query) {
    return searchGoogle(text, newTab);
  }

  browser.search.query({ text, disposition: newTab ? 'NEW_TAB' : 'CURRENT_TAB' }).catch((error) => {
    console.error('Search API error:', error);
    searchGoogle(text, newTab);
  });
}
