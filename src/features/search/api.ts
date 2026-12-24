import { browser } from 'wxt/browser';

export function search(text: string) {
  const fallback = () => {
    window.location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
  };

  if (!browser?.search?.query) {
    return fallback();
  }

  browser.search.query({ text, disposition: 'CURRENT_TAB' }).catch((error) => {
    console.error('Search API error:', error);
    fallback();
  });
}
