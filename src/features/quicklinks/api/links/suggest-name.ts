import { withProtocol } from '@/utils/links/with-protocol';

const SPELLINGS: Record<string, string> = {
  bbc: 'BBC',
  chatgpt: 'ChatGPT',
  cnn: 'CNN',
  github: 'GitHub',
  gitlab: 'GitLab',
  imdb: 'IMDb',
  linkedin: 'LinkedIn',
  paypal: 'PayPal',
  soundcloud: 'SoundCloud',
  stackoverflow: 'Stack Overflow',
  tiktok: 'TikTok',
  whatsapp: 'WhatsApp',
  youtube: 'YouTube',
};

const SECOND_LEVEL = ['ac', 'co', 'com', 'gov', 'org'];

const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export function suggestName(address: string) {
  const url = withProtocol(address.trim());

  if (!address.trim() || !URL.canParse(url)) {
    return '';
  }

  const { hostname } = new URL(url);

  if (/^[\d.]+$|^\[/.test(hostname)) {
    return hostname;
  }

  const parts = hostname.replace(/^www\./, '').split('.');
  const site = parts.length > 2 && SECOND_LEVEL.includes(parts.at(-2)!) ? -3 : -2;
  const word = parts.at(site) ?? parts[0]!;
  const name = SPELLINGS[word] ?? word.split('-').map(capitalise).join(' ');
  const before = parts.at(site - 1);

  return before && parts.length > -site ? `${name} ${capitalise(before)}` : name;
}
