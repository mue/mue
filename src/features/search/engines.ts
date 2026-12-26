import { isValidUrl } from '@/utils/links/is-valid-url';

export const GOOGLE = 'https://www.google.com/search?q=';

export const ENGINES = [
  { id: 'duckduckgo', name: 'DuckDuckGo', address: 'https://duckduckgo.com/?q=' },
  { id: 'google', name: 'Google', address: GOOGLE },
  { id: 'bing', name: 'Bing', address: 'https://www.bing.com/search?q=' },
  { id: 'brave', name: 'Brave Search', address: 'https://search.brave.com/search?q=' },
  { id: 'ecosia', name: 'Ecosia', address: 'https://www.ecosia.org/search?q=' },
  { id: 'kagi', name: 'Kagi', address: 'https://kagi.com/search?q=' },
  { id: 'qwant', name: 'Qwant', address: 'https://www.qwant.com/?q=' },
  { id: 'startpage', name: 'Startpage', address: 'https://www.startpage.com/sp/search?query=' },
  { id: 'ask', name: 'Ask', address: 'https://www.ask.com/web?q=' },
  { id: 'yahoo', name: 'Yahoo', address: 'https://search.yahoo.com/search?p=' },
  { id: 'yahoojp', name: 'Yahoo! JAPAN', address: 'https://search.yahoo.co.jp/search?p=' },
  { id: 'yandex', name: 'Яндекс', address: 'https://yandex.ru/search/?text=' },
  { id: 'baidu', name: '百度', address: 'https://www.baidu.com/s?wd=' },
  { id: 'naver', name: 'NAVER', address: 'https://search.naver.com/search.naver?query=' },
];

const QUERY = '%s';

export function addressWith(address: string, text: string) {
  const query = encodeURIComponent(text);

  return address.includes(QUERY) ? address.replaceAll(QUERY, () => query) : `${address}${query}`;
}

export const isSearchAddress = (address: string) => isValidUrl(addressWith(address.trim(), 'mue'));

export function chosenAddress(engine: string, customUrl: string, text: string) {
  if (engine === 'custom') {
    return isSearchAddress(customUrl) ? addressWith(customUrl.trim(), text) : null;
  }

  const known = ENGINES.find(({ id }) => id === engine);

  return known ? addressWith(known.address, text) : null;
}
