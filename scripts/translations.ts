import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

type Tree = { [key: string]: string | Tree };

const root = fileURLToPath(new URL('..', import.meta.url));
const localesDir = join(root, 'src/i18n/locales');
const languagesFile = join(root, 'src/i18n/languages.json');
const BASE = 'en-GB';
const ENGLISH_VARIANTS = ['en-US'];

const read = (file: string): Tree => JSON.parse(readFileSync(file, 'utf8'));
const write = (file: string, data: unknown) => {
  return writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
};

const sorted = (tree: Tree): Tree => {
  return Object.fromEntries(
    Object.keys(tree)
      .sort()
      .map((key) => {
        const value = tree[key]!;

        return [key, typeof value === 'string' ? value : sorted(value)];
      }),
  );
};

const prune = (tree: Tree, base: Tree): Tree => {
  const result: Tree = {};

  for (const [key, value] of Object.entries(tree)) {
    const baseValue = base[key];

    if (baseValue === undefined) {
      continue;
    }

    if (typeof value === 'object' && typeof baseValue === 'object') {
      const nested = prune(value, baseValue);

      if (Object.keys(nested).length) {
        result[key] = nested;
      }
    } else if (
      typeof value === 'string' &&
      typeof baseValue === 'string' &&
      value.trim() &&
      value !== baseValue
    ) {
      result[key] = value;
    }
  }

  return result;
};

const keys = (tree: Tree, prefix = ''): string[] => {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : keys(value, `${prefix}${key}.`),
  );
};

const sourceFiles = (dir: string): string[] => {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);

    if (entry.isDirectory()) {
      return entry.name === 'i18n' ? [] : sourceFiles(path);
    }

    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
};

const base = sorted(read(join(localesDir, `${BASE}.json`)));

write(join(localesDir, `${BASE}.json`), base);
const baseKeys = keys(base);

const percentages: Record<string, number> = { [BASE]: 100 };

for (const file of readdirSync(localesDir).filter((name) => name.endsWith('.json'))) {
  const locale = file.slice(0, -'.json'.length);

  if (locale === BASE) {
    continue;
  }

  const path = join(localesDir, file);
  const pruned = sorted(prune(read(path), base));

  write(path, pruned);

  percentages[locale] = ENGLISH_VARIANTS.includes(locale)
    ? 100
    : Math.round((keys(pruned).length / baseKeys.length) * 1000) / 10;
}

const languages: { value: string; name: string }[] = JSON.parse(
  readFileSync(languagesFile, 'utf8'),
);

write(
  languagesFile,
  languages.map((language) => ({ ...language, percent: percentages[language.value] ?? 0 })),
);

const source = ['src', 'scripts']
  .flatMap((dir) => sourceFiles(join(root, dir)))
  .map((file) => readFileSync(file, 'utf8'))
  .join('\n');

const dynamicPrefixes = [...source.matchAll(/`([a-z][a-z0-9_.]*[._])\$\{/g)].map(
  (match) => match[1]!,
);

const USED_BY_WEBSITE = 'marketplace.discover.';

const unused = baseKeys.filter((key) => {
  if (key.startsWith(USED_BY_WEBSITE)) {
    return false;
  }

  const lookups = [key, key.replace(/_(one|other)$/, '')];

  if (
    lookups.some((lookup) => source.includes(`'${lookup}'`) || source.includes(`\`${lookup}\``))
  ) {
    return false;
  }

  return !dynamicPrefixes.some((prefix) => lookups.some((lookup) => lookup.startsWith(prefix)));
});

console.log(`Pruned and sorted ${Object.keys(percentages).length} locales`);

if (unused.length) {
  console.log(`Possibly unused keys:\n  ${unused.join('\n  ')}`);
}
