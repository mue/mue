const LINK =
  /(?:https?:\/\/|www\.)\S+|\S+@\S+\.\w+|(?<!\S)@[\w.]+|\b[\w-]+\.(?:com|net|org|co|io|me|ly|photo|photography)(?:\/\S*)?(?!\w)/gi;
const HASHTAGS = /(?<!\S)#[\p{L}\p{N}_]+/gu;

const PROMOTION =
  /\b(?:buy me a|coffee\b.*\bsupport|support (?:me|my)|appreciate my|like my (?:work|photos)|follow (?:me|my)|instagram|insta|ig|facebook|twitter|tiktok|youtube|patreon|paypal|ko-?fi|donat\w+|subscribe|check out|(?:see|find|view) more|more (?:photos|pictures|images|work|of my)|my (?:website|portfolio|shop|store|profile)|prints? (?:available|for sale)|(?:please|must) credit|credit (?:me|is|would)|tag me|link in)\b/i;

const SEPARATOR = /\s+(?:-{1,3}|[–—|•])\s+|\s*\n+\s*/;
const SENTENCE = /(?<=[.!?])\s+/;

const tidySentence = (sentence: string) => {
  const words = sentence.replace(LINK, '').replace(HASHTAGS, '').replace(/\s+/g, ' ').trim();
  const changed = words !== sentence.trim();
  const text = changed ? words.replace(/[\s:;,(–—-]+$/, '') : words;

  return PROMOTION.test(text) || !/[\p{L}\p{N}]/u.test(text) ? '' : text;
};

export function tidyDescription(description?: string | null) {
  return (description ?? '')
    .split(SEPARATOR)
    .map((part) => part.split(SENTENCE).map(tidySentence).filter(Boolean).join(' '))
    .filter(Boolean)
    .join(' – ');
}
