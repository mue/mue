import type { CustomQuote } from '@/features/quote/settings';

const BULLET = /^\s*(?:[-*•]|\d{1,3}[.)])\s+/;
const AUTHOR_LINE = /^\s*[—–~]\s*(\S.*)$/;
const COLUMNS = /^([^\t]+)\t+([^\t]*)$/;
const COMMA = /^"((?:[^"]|"")+)"\s*,\s*"?([^"]*)"?$/;
const AFTER_DASH = /^(.*(?:\s|["”’»']))[-–—~]\s*([^-–—~]+)$/;
const QUOTED = /^["“„«](.*)["”“»]$/;
const MOST_NAME_WORDS = 6;

const isName = (text: string) => {
  return (
    /^[^\p{Ll}\d]/u.test(text) &&
    !/[.!?,;:]$/.test(text.replace(/\b(?:[A-Z]|Jr|Sr)\.$/, '')) &&
    text.split(/\s+/).length <= MOST_NAME_WORDS
  );
};

const withoutMarks = (text: string) => {
  const trimmed = text.trim();
  const inside = QUOTED.exec(trimmed)?.[1];

  return inside === undefined || /["“”«»]/.test(inside) ? trimmed : inside.trim();
};

function quoteIn(line: string): CustomQuote {
  const text = line.replace(BULLET, '').trim();
  const comma = COMMA.exec(text);

  if (comma) {
    return { quote: comma[1]!.replaceAll('""', '"').trim(), author: comma[2]!.trim() };
  }

  const [, quote, author] = COLUMNS.exec(text) ?? AFTER_DASH.exec(text) ?? [];
  const name = author?.trim() ?? '';

  return quote && (text.includes('\t') || isName(name))
    ? { quote: withoutMarks(quote), author: withoutMarks(name) }
    : { quote: withoutMarks(text), author: '' };
}

export function splitQuotes(text: string) {
  const quotes: CustomQuote[] = [];

  for (const line of text.split(/\r?\n/).filter((each) => each.trim())) {
    const name = AUTHOR_LINE.exec(line)?.[1]?.trim();
    const last = quotes.at(-1);

    if (name && last && !last.author) {
      last.author = name;
    } else {
      quotes.push(quoteIn(line));
    }
  }

  return quotes;
}
