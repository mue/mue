import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type Tree = { [key: string]: string | Tree };

const BASE = 'en-GB';
const ENGLISH_VARIANTS = ['en-US'];

const read = (file: string): Tree => JSON.parse(readFileSync(file, 'utf8'));

const flatten = (tree: Tree, prefix = ''): [string, string][] => {
  return Object.entries(tree).flatMap(([key, value]) => {
    return typeof value === 'string'
      ? [[`${prefix}${key}`, value]]
      : flatten(value, `${prefix}${key}.`);
  });
};

export function completionOf(localesDir: string) {
  const english = new Set(flatten(read(join(localesDir, `${BASE}.json`))).map(([key]) => key));
  const percentages: Record<string, number> = {};

  for (const file of readdirSync(localesDir).filter((name) => name.endsWith('.json'))) {
    const locale = file.slice(0, -'.json'.length);

    if (locale === BASE || ENGLISH_VARIANTS.includes(locale)) {
      percentages[locale] = 100;
      continue;
    }

    const translated = flatten(read(join(localesDir, file))).filter(([key, text]) => {
      return english.has(key) && text.trim() !== '';
    });

    percentages[locale] = Math.round((translated.length / english.size) * 1000) / 10;
  }

  return percentages;
}
