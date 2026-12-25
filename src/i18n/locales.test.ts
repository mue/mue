import { expect, it } from 'vitest';

import languages from '@/i18n/languages.json';

type Tree = { [key: string]: Tree | string };

const files = import.meta.glob<Tree>('./locales/*.json', { eager: true, import: 'default' });

const flatten = (tree: Tree, prefix = ''): [string, string][] => {
  return Object.entries(tree).flatMap(([key, value]): [string, string][] => {
    return typeof value === 'string'
      ? [[`${prefix}${key}`, value]]
      : flatten(value, `${prefix}${key}.`);
  });
};

const placeholders = (text: string): string[] => text.match(/\{\w+\}/g) ?? [];

const english = Object.fromEntries(flatten(files['./locales/en-GB.json']!));

const englishOf = (key: string) => {
  return english[key] ?? english[key.replace(/_(zero|one|two|few|many|other)$/, '_other')];
};

const FILLED_IN_BY_CODE = ['date.widget.week'];

const TO_FIX_IN_WEBLATE = [
  'id-ID: weather.widget.feels_like {jumlah}',
  'pt: weather.widget.feels_like {quantia}',
];

const translations = Object.entries(files).map(([path, tree]) => {
  return { locale: path.slice('./locales/'.length, -'.json'.length), texts: flatten(tree) };
});

it('offers every translation in the list of languages, and no others', () => {
  const offered = languages.map(({ value }) => value).sort();

  expect(offered).toEqual(translations.map(({ locale }) => locale).sort());
});

it('has only texts that English has', () => {
  const unknown = translations.flatMap(({ locale, texts }) => {
    return texts.filter(([key]) => !englishOf(key)).map(([key]) => `${locale}: ${key}`);
  });

  expect(unknown).toEqual([]);
});

it('never shows people a placeholder that nothing fills in', () => {
  const broken = translations.flatMap(({ locale, texts }) => {
    return texts
      .filter(([key]) => !FILLED_IN_BY_CODE.includes(key))
      .flatMap(([key, text]) => {
        const known = placeholders(englishOf(key) ?? '');

        return placeholders(text)
          .filter((name) => !known.includes(name))
          .map((name) => `${locale}: ${key} ${name}`);
      });
  });

  expect(broken.filter((problem) => !TO_FIX_IN_WEBLATE.includes(problem))).toEqual([]);
});
