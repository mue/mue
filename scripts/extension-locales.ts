import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const BASE = 'en-GB';
const NAME = 'Mue';
const DESCRIPTION = 'app.extension_description';

const CHROME_CODES: Record<string, string> = {
  'de-DE': 'de',
  'id-ID': 'id',
  pt: 'pt_PT',
  'tr-TR': 'tr',
  'zh-Hant': 'zh_TW',
};

const UNSUPPORTED_BY_CHROME = ['arz', 'az', 'azb', 'peo'];

const localesDir = resolve(import.meta.dirname, '../src/i18n/locales');

type Tree = { [key: string]: Tree | string } | string | undefined;

function description(locale: string) {
  const tree: Tree = JSON.parse(readFileSync(join(localesDir, `${locale}.json`), 'utf8'));

  return DESCRIPTION.split('.').reduce<Tree>(
    (node, key) => (typeof node === 'object' ? node[key] : undefined),
    tree,
  ) as string | undefined;
}

export function extensionLocales() {
  const fallback = description(BASE);

  const file = (code: string, message = fallback) => {
    return {
      relativeDest: `_locales/${code}/messages.json`,
      contents: JSON.stringify({ name: { message: NAME }, description: { message } }),
    };
  };

  const locales = readdirSync(localesDir)
    .map((name) => name.slice(0, -'.json'.length))
    .filter((locale) => !UNSUPPORTED_BY_CHROME.includes(locale));

  return [
    file('en'),
    ...locales.map((locale) =>
      file(CHROME_CODES[locale] ?? locale.replace('-', '_'), description(locale)),
    ),
  ];
}
